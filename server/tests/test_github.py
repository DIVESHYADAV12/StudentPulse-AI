import unittest
from unittest.mock import AsyncMock, patch

import httpx
from fastapi import HTTPException

from app.models.profile import GitHubSyncRequest
from app.routes import profile
from app.services import github_service as github


class GitHubTests(unittest.IsolatedAsyncioTestCase):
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


if __name__ == "__main__":
    unittest.main()
