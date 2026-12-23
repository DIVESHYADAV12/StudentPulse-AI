import unittest
import asyncio
import time
from unittest.mock import AsyncMock, patch

import httpx
from fastapi import HTTPException

from app.models.profile import GitHubSyncRequest
from app.routes import profile
from app.services import github_service as github


class GitHubTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        github._cache.clear()
        github._cooldown_until = 0
        github._lock = asyncio.Lock()
        self.token_patch = patch.object(github.settings, "GITHUB_TOKEN", "")
        self.token_patch.start()
        self.addCleanup(self.token_patch.stop)

    def client_patch(self, handler):
        client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        return patch.object(github.httpx, "AsyncClient", return_value=client)

    async def test_all_repository_pages_are_fetched(self):
        pages = []

        def handler(request):
            if request.url.path == "/users/harix28":
                return httpx.Response(200, json={"public_repos": 101})
            page = int(request.url.params["page"])
            pages.append(page)
            count = 100 if page == 1 else 1
            return httpx.Response(200, json=[
                {"name": f"repo-{page}-{i}", "language": "Python",
                 "html_url": f"https://github.com/harix28/repo-{page}-{i}"}
                for i in range(count)
            ])

        with self.client_patch(handler):
            result = await github.fetch_github_profile(" @harix28 ")
        self.assertEqual(pages, [1, 2])
        self.assertEqual(len(result.repositories), 101)
        self.assertIn("Git", result.detected_skills)

    async def test_failed_second_page_does_not_return_partial_success(self):
        def handler(request):
            if request.url.path == "/users/harix28":
                return httpx.Response(200, json={"public_repos": 101})
            if request.url.params["page"] == "1":
                return httpx.Response(200, json=[{"name": str(i)} for i in range(100)])
            return httpx.Response(403, json={"message": "rate limited"})

        with self.client_patch(handler), self.assertRaises(github.GitHubUnavailable):
            await github.fetch_github_profile("harix28")

    async def test_upstream_failure_never_overwrites_saved_profile(self):
        for status in (403, 429, 500):
            github._cooldown_until = 0
            def handler(request):
                if request.url.path == "/users/harix28":
                    return httpx.Response(200, json={"public_repos": 17})
                return httpx.Response(status)

            save = AsyncMock()
            with self.subTest(status=status), self.client_patch(handler), patch.object(profile, "update_profile", save):
                with self.assertRaises(HTTPException) as error:
                    await profile.sync_github(GitHubSyncRequest(username="harix28"), {"id": "test"})
                self.assertEqual(error.exception.status_code, 503)
                save.assert_not_awaited()

    async def test_empty_account_is_a_valid_success(self):
        def handler(request):
            return httpx.Response(200, json=[] if request.url.path.endswith("/repos") else {"public_repos": 0})

        with self.client_patch(handler):
            result = await github.fetch_github_profile("new-user")
        self.assertEqual(result.repositories, [])

    async def test_unknown_user_returns_not_found(self):
        with self.client_patch(lambda request: httpx.Response(404)):
            self.assertIsNone(await github.fetch_github_profile("unknown-user"))

    async def test_invalid_username_does_not_make_request(self):
        with patch.object(github.httpx, "AsyncClient") as client:
            self.assertIsNone(await github.fetch_github_profile("user/repos?extra=true"))
            client.assert_not_called()

    async def test_profile_links_and_handles_resolve_to_same_user(self):
        for value in ["harix28", "@harix28", "https://github.com/harix28/", "github.com/harix28?tab=repositories"]:
            github._cache.clear()
            paths = []

            def handler(request):
                paths.append(request.url.path)
                return httpx.Response(200, json=[] if request.url.path.endswith("/repos") else {"login": "harix28", "public_repos": 0})

            with self.subTest(value=value), self.client_patch(handler):
                result = await github.fetch_github_profile(value)
                self.assertEqual(result.username, "harix28")
                self.assertEqual(paths, ["/users/harix28", "/users/harix28/repos"])

    async def test_repository_urls_are_not_treated_as_profile_links(self):
        with patch.object(github.httpx, "AsyncClient") as client:
            for value in ["https://github.com/harix28/StudentPulse-AI", "https://example.com/harix28"]:
                self.assertIsNone(await github.fetch_github_profile(value))
            client.assert_not_called()

    async def test_server_token_is_sent_to_github(self):
        observed = []

        def handler(request):
            observed.append(request.headers.get("authorization"))
            return httpx.Response(200, json=[] if request.url.path.endswith("/repos") else {"login": "harix28"})

        with self.client_patch(handler), patch.object(github.settings, "GITHUB_TOKEN", "test-token"):
            await github.fetch_github_profile("harix28")
        self.assertEqual(observed, ["Bearer test-token", "Bearer test-token"])

    async def test_concurrent_repeated_syncs_share_a_cached_snapshot(self):
        calls = []

        def handler(request):
            calls.append(request.url.path)
            return httpx.Response(200, json=[] if request.url.path.endswith("/repos") else {"login": "harix28"})

        with self.client_patch(handler):
            first, second = await asyncio.gather(github.fetch_github_profile("harix28"), github.fetch_github_profile("https://github.com/HARIX28"))
            first.repositories.append("outside mutation")
            third = await github.fetch_github_profile("@harix28")
        self.assertEqual(len(calls), 2)
        self.assertEqual(first.sync_status, "live")
        self.assertEqual(second.sync_status, "cached")
        self.assertEqual(third.repositories, [])

    async def test_rate_limit_cooldown_respects_retry_after_without_more_requests(self):
        calls = []

        def handler(request):
            calls.append(request)
            return httpx.Response(429, headers={"Retry-After": "120"})

        with self.client_patch(handler):
            for username in ["harix28", "another-user"]:
                with self.assertRaises(github.GitHubUnavailable) as error:
                    await github.fetch_github_profile(username)
                self.assertEqual(error.exception.reason, "rate_limited")
                self.assertGreaterEqual(error.exception.retry_after, 119)
        self.assertEqual(len(calls), 1)

    async def test_primary_limit_uses_reset_time(self):
        with patch.object(github.time, "time", return_value=1000), self.assertRaises(github.GitHubUnavailable) as error:
            github._check_response(httpx.Response(403, headers={"X-RateLimit-Remaining": "0", "X-RateLimit-Reset": "1300"}))
        self.assertEqual(error.exception.retry_after, 300)

    async def test_saved_fallback_is_labelled_and_never_overwrites_data(self):
        saved = {"github_username": "harix28", "github_repos": [{"name": "StudentPulse-AI", "html_url": "https://github.com/harix28/StudentPulse-AI"}]}
        save = AsyncMock()
        with patch.object(profile, "fetch_github_profile", AsyncMock(side_effect=github.GitHubUnavailable("rate_limited", 90))), patch.object(profile, "get_or_create_profile", AsyncMock(return_value=saved)), patch.object(profile, "update_profile", save):
            result = await profile.sync_github(GitHubSyncRequest(username="https://github.com/HARIX28"), {"id": "test"})
        self.assertEqual(result.sync_status, "saved")
        self.assertIn("no fresh sync", result.notice)
        self.assertEqual(result.retry_after, 90)
        save.assert_not_awaited()

    async def test_saved_fallback_cannot_show_old_account_as_new_account(self):
        saved = {"github_username": "harix28", "github_repos": [{"name": "old"}]}
        with patch.object(profile, "fetch_github_profile", AsyncMock(side_effect=github.GitHubUnavailable("rate_limited", 90))), patch.object(profile, "get_or_create_profile", AsyncMock(return_value=saved)):
            with self.assertRaises(HTTPException) as error:
                await profile.sync_github(GitHubSyncRequest(username="different-user"), {"id": "test"})
        self.assertEqual(error.exception.headers["Retry-After"], "90")

    async def test_invalid_token_has_clear_error_and_is_not_cached(self):
        with self.client_patch(lambda request: httpx.Response(401)), self.assertRaises(github.GitHubUnavailable) as error:
            await github.fetch_github_profile("harix28")
        self.assertEqual(error.exception.reason, "token_invalid")
        self.assertEqual(github._cache, {})


if __name__ == "__main__":
    unittest.main()
