import httpx
import logging
import re
import asyncio
import time
import math
from typing import Optional, List, Dict, Set
from collections import Counter
from collections import OrderedDict
from urllib.parse import urlsplit
from app.models.profile import GitHubSyncResponse, GitHubRepoSummary
from app.config import settings

logger = logging.getLogger("studentpulse.github")


class GitHubUnavailable(Exception):
    """Upstream failure: callers must preserve previously synced repositories."""

    def __init__(self, reason="unavailable", retry_after=0):
        self.reason = reason
        self.retry_after = max(0, math.ceil(retry_after))
        super().__init__(reason)


_cache = OrderedDict()
_lock = asyncio.Lock()
_cooldown_until = 0.0


def _check_response(response):
    global _cooldown_until
    if response.status_code == 200:
        return
    remaining = response.headers.get("x-ratelimit-remaining")
    try:
        message = str(response.json().get("message", "")).lower()
    except (ValueError, AttributeError):
        message = ""
    limited = response.status_code == 429 or (
        response.status_code == 403 and (remaining == "0" or "rate limit" in message)
    )
    if limited:
        delays = []
        for value, is_reset in [(response.headers.get("retry-after"), False),
                                (response.headers.get("x-ratelimit-reset") if remaining == "0" else None, True)]:
            try:
                seconds = float(value) - (time.time() if is_reset else 0)
                if math.isfinite(seconds) and seconds > 0:
                    delays.append(max(seconds, 1))
            except (ValueError, TypeError):
                pass
        delay = max(delays, default=60.0)
        _cooldown_until = max(_cooldown_until, time.monotonic() + delay)
        raise GitHubUnavailable("rate_limited", delay)
    raise GitHubUnavailable("token_invalid" if response.status_code == 401 else "unavailable")


def normalize_github_username(username):
    normalized = username.strip().lstrip("@")
    if normalized.lower().startswith(("https://", "http://", "github.com/", "www.github.com/")):
        try:
            parsed = urlsplit(normalized if "://" in normalized else "https://" + normalized)
        except ValueError:
            return None
        if parsed.netloc.lower() not in {"github.com", "www.github.com"}:
            return None
        normalized = parsed.path.strip("/")
    return normalized if re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?", normalized) else None

# Canonical tech keywords dictionary for scanning repo titles and descriptions
KNOWN_TECH_KEYWORDS = [
    "React", "Vue", "Angular", "Next.js", "Nuxt", "Svelte",
    "FastAPI", "Flask", "Django", "Express", "Node.js", "NestJS", "Spring Boot",
    "Tailwind CSS", "Bootstrap", "Sass", "Material-UI", "Chakra UI",
    "PostgreSQL", "MySQL", "MongoDB", "SQLite", "Redis", "Prisma", "SQLAlchemy",
    "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Firebase", "Supabase",
    "GraphQL", "REST API", "WebSockets", "gRPC", "Kafka", "RabbitMQ",
    "TypeScript", "JavaScript", "Python", "Go", "Golang", "Rust", "Java", "C++", "C#", "PHP",
    "PyTorch", "TensorFlow", "Scikit-Learn", "Pandas", "NumPy", "OpenCV", "LangChain",
    "Jest", "PyTest", "Cypress", "Selenium", "Git"
]

def extract_tech_stack_for_repo(repo: Dict) -> List[str]:
    """
    Extracts and standardizes the tech stack for a repository from its language,
    topics, name, and description.
    """
    techs: Set[str] = set()

    # 1. Primary language
    primary_lang = repo.get("language")
    if primary_lang:
        techs.add(primary_lang)

    # 2. Topics / tags
    topics = repo.get("topics", [])
    for topic in topics:
        topic_clean = topic.strip().replace("-", " ").title()
        # Look for known match or format nicely
        matched_known = next((k for k in KNOWN_TECH_KEYWORDS if k.lower() == topic.lower().replace("-", "")), None)
        if matched_known:
            techs.add(matched_known)
        else:
            techs.add(topic_clean)

    # 3. Scan name and description for prominent tech keywords
    text_corpus = f"{repo.get('name', '')} {repo.get('description', '')}"
    for kw in KNOWN_TECH_KEYWORDS:
        # Match as whole word case-insensitively
        pattern = r'\b' + re.escape(kw.lower()) + r'\b'
        if re.search(pattern, text_corpus.lower()):
            techs.add(kw)

    return sorted(list(techs), key=lambda x: (x != primary_lang, x))

async def _fetch_remote_profile(username: str) -> Optional[GitHubSyncResponse]:
    """
    Fetches public profile and ALL public repositories for a GitHub user.
    Extracts comprehensive tech stack tags for every project.
    """
    clean_username = normalize_github_username(username)
    if not clean_username:
        return None

    headers = {
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "StudentPulse-AI-Platform"
    }
    if settings.GITHUB_TOKEN.strip():
        headers["Authorization"] = "Bearer " + settings.GITHUB_TOKEN.strip()

    async with httpx.AsyncClient(timeout=12.0) as client:
        try:
            # 1. Fetch user base info
            user_res = await client.get(
                f"https://api.github.com/users/{clean_username}",
                headers=headers
            )
            
            if user_res.status_code == 404:
                return None
            if user_res.status_code != 200:
                logger.warning(f"GitHub API returned status {user_res.status_code} for user {clean_username}")
                _check_response(user_res)
                
            user_data = user_res.json()

            # 2. Fetch all public repositories (up to 100 per page, sorted by updated)
            repos_data = []
            page = 1
            while True:
                repos_res = await client.get(
                    f"https://api.github.com/users/{clean_username}/repos",
                    params={"per_page": 100, "sort": "updated", "page": page},
                    headers=headers,
                )
                if repos_res.status_code != 200:
                    logger.warning("GitHub repository API returned status %s", repos_res.status_code)
                    _check_response(repos_res)
                batch = repos_res.json()
                if not isinstance(batch, list) or not all(isinstance(repo, dict) for repo in batch):
                    raise GitHubUnavailable()
                repos_data.extend(batch)
                if len(batch) < 100:
                    break
                page += 1

            # 3. Analyze repositories, languages, and technologies
            languages = []
            detected_skills: Set[str] = set()
            repo_summaries: List[GitHubRepoSummary] = []

            for repo in repos_data:
                lang = repo.get("language")
                if lang:
                    languages.append(lang)
                    detected_skills.add(lang)

                topics = repo.get("topics", [])
                for topic in topics:
                    detected_skills.add(topic.title())

                repo_tech_stack = extract_tech_stack_for_repo(repo)
                for t in repo_tech_stack:
                    detected_skills.add(t)

                repo_summaries.append(GitHubRepoSummary(
                    name=repo.get("name", ""),
                    description=repo.get("description"),
                    language=lang,
                    stars=repo.get("stargazers_count", 0),
                    forks=repo.get("forks_count", 0),
                    html_url=repo.get("html_url", ""),
                    topics=topics,
                    tech_stack=repo_tech_stack,
                    updated_at=repo.get("updated_at"),
                    is_fork=bool(repo.get("fork", False))
                ))

            # Git is inherently used across synced GitHub repositories
            if repo_summaries:
                detected_skills.add("Git")

            # Calculate top languages ordered by occurrence
            lang_counts = Counter(languages)
            top_languages = [lang for lang, _ in lang_counts.most_common(6)]

            return GitHubSyncResponse(
                username=user_data.get("login") or clean_username,
                name=user_data.get("name"),
                avatar_url=user_data.get("avatar_url"),
                bio=user_data.get("bio"),
                public_repos=user_data.get("public_repos", len(repo_summaries)),
                top_languages=top_languages,
                detected_skills=sorted(list(detected_skills))[:25],
                repositories=repo_summaries # All repositories returned!
            )

        except (httpx.RequestError, ValueError, TypeError, AttributeError) as e:
            logger.warning("GitHub API request failed: %s", type(e).__name__)
            raise GitHubUnavailable() from None


async def fetch_github_profile(username: str) -> Optional[GitHubSyncResponse]:
    """Coalesce syncs and reuse public snapshots for five minutes.

    Failed/partial responses never enter the cache. Cooldowns apply across users
    because requests share the server's GitHub API quota.
    """
    normalized = normalize_github_username(username)
    if not normalized:
        return None
    key = normalized.casefold()
    try:
        async with asyncio.timeout(30):
            async with _lock:
                cached = _cache.get(key)
                if cached and cached[0] > time.monotonic():
                    _cache.move_to_end(key)
                    result = cached[1].model_copy(deep=True)
                    result.sync_status = "cached"
                    result.notice = "Using a recent GitHub snapshot (up to 5 minutes old)."
                    return result
                remaining = _cooldown_until - time.monotonic()
                if remaining > 0:
                    raise GitHubUnavailable("rate_limited", remaining)
                result = await _fetch_remote_profile(normalized)
                if result is not None:
                    _cache[key] = (time.monotonic() + 300, result.model_copy(deep=True))
                    _cache.move_to_end(key)
                    while len(_cache) > 128:
                        _cache.popitem(last=False)
                return result
    except TimeoutError:
        raise GitHubUnavailable("timeout") from None
