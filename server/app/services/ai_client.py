"""Bounded AI requests, validated JSON and provider Retry-After handling."""
import asyncio
import json
import math
import time
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import TypeVar

import httpx
from pydantic import BaseModel, ValidationError
from app.config import settings

T = TypeVar('T', bound=BaseModel)


class AIUnavailable(Exception):
    def __init__(self, code='ai_unavailable', retry_after=0):
        self.code = code
        self.retry_after = max(0, math.ceil(retry_after))
        self.message = (f'AI is busy. Please try again in {self.retry_after} seconds.'
                        if code == 'ai_rate_limited' else
                        'AI is temporarily unavailable. Your work is saved; please try again.')
        super().__init__(self.message)


def parse_ai_json(text: str, schema: type[T]) -> T:
    """Accept fenced JSON and normalize unescaped control characters in strings.

    This still requires a complete JSON object conforming to the response model;
    truncated output, arrays, missing fields and wrong field types are rejected.
    """
    if not isinstance(text, str):
        raise AIUnavailable('ai_invalid_response')
    text = text.strip()
    if text.startswith('```') and text.endswith('```'):
        text = text.split('\n', 1)[-1].rsplit('```', 1)[0].strip()
    try:
        data = json.loads(text, strict=False)
        if not isinstance(data, dict):
            raise ValueError('Expected object')
        return schema.model_validate(data, strict=True)
    except (ValueError, TypeError, ValidationError):
        raise AIUnavailable('ai_invalid_response') from None


def retry_seconds(value):
    try:
        seconds = float(value)
        return max(1, math.ceil(seconds)) if math.isfinite(seconds) else 30
    except (TypeError, ValueError):
        try:
            when = parsedate_to_datetime(value)
            if when.tzinfo is None:
                when = when.replace(tzinfo=timezone.utc)
            return max(1, math.ceil((when - datetime.now(timezone.utc)).total_seconds()))
        except (TypeError, ValueError, OverflowError):
            return 30


class AITransport:
    def __init__(self, transport=None):
        self.transport = transport
        self.cooldowns = {}
        self.locks = {}

    async def request(self, provider, url, **kwargs):
        # One short retry at most, including lock wait, request, and backoff.
        try:
            async with asyncio.timeout(settings.AI_REQUEST_TIMEOUT_SECONDS):
                lock = self.locks.setdefault(provider, asyncio.Lock())
                async with lock:
                    remaining = self.cooldowns.get(provider, 0) - time.monotonic()
                    if remaining > 0:
                        raise AIUnavailable('ai_rate_limited', remaining)
                    async with httpx.AsyncClient(timeout=settings.AI_REQUEST_TIMEOUT_SECONDS, transport=self.transport) as client:
                        for attempt in range(2):
                            try:
                                response = await client.post(url, **kwargs)
                            except httpx.TransportError:
                                if attempt == 0:
                                    await asyncio.sleep(.5)
                                    continue
                                raise AIUnavailable() from None
                            if response.status_code == 429:
                                delay = retry_seconds(response.headers.get('retry-after'))
                                self.cooldowns[provider] = time.monotonic() + delay
                                if attempt == 0 and delay <= 2:
                                    await asyncio.sleep(delay)
                                    continue
                                raise AIUnavailable('ai_rate_limited', delay)
                            if response.status_code >= 500 and attempt == 0:
                                await asyncio.sleep(.5)
                                continue
                            if response.is_error:
                                # Do not leak provider payloads, prompts, URLs or credentials.
                                raise AIUnavailable('ai_provider_error')
                            self.cooldowns.pop(provider, None)
                            return response
        except (TimeoutError, httpx.TimeoutException):
            raise AIUnavailable('ai_timeout') from None
        raise AIUnavailable()


transport = AITransport()


async def groq_text(messages, *, temperature=.3, max_tokens=700) -> str:
    """Plain chat does not need the provider's fragile JSON-generation mode."""
    if not settings.GROQ_API_KEY:
        raise AIUnavailable('ai_not_configured')
    response = await transport.request(
        'groq', 'https://api.groq.com/openai/v1/chat/completions',
        headers={'Authorization': 'Bearer ' + settings.GROQ_API_KEY},
        json={'model': settings.GROQ_MODEL, 'messages': messages,
              'temperature': temperature, 'max_tokens': max_tokens},
    )
    try:
        choice = response.json()['choices'][0]
        content = choice['message']['content']
        if not isinstance(content, str) or not content.strip() or choice.get('finish_reason') == 'length':
            raise ValueError('Incomplete reply')
        return content.strip()
    except (KeyError, IndexError, TypeError, ValueError):
        raise AIUnavailable('ai_invalid_response') from None


async def groq_json(messages, schema: type[T], *, temperature=.3, max_tokens=1800) -> T:
    if not settings.GROQ_API_KEY:
        raise AIUnavailable('ai_not_configured')
    response = await transport.request(
        'groq', 'https://api.groq.com/openai/v1/chat/completions',
        headers={'Authorization': 'Bearer ' + settings.GROQ_API_KEY},
        json={'model': settings.GROQ_MODEL, 'messages': messages,
              'response_format': {'type': 'json_object'},
              'temperature': temperature, 'max_tokens': max_tokens},
    )
    try:
        content = response.json()['choices'][0]['message']['content']
    except (KeyError, IndexError, TypeError, ValueError):
        raise AIUnavailable('ai_invalid_response') from None
    return parse_ai_json(content, schema)


async def gemini_json(prompt, schema: type[T]) -> T:
    if not settings.GEMINI_API_KEY:
        raise AIUnavailable('ai_not_configured')
    response = await transport.request(
        'gemini', 'https://generativelanguage.googleapis.com/v1beta/models/' + settings.GEMINI_MODEL + ':generateContent',
        headers={'x-goog-api-key': settings.GEMINI_API_KEY},
        json={'contents': [{'parts': [{'text': prompt}]}],
              'generationConfig': {'responseMimeType': 'application/json',
                                   'responseJsonSchema': schema.model_json_schema(),
                                   'temperature': .3}},
    )
    try:
        content = ''.join(p.get('text', '') for p in response.json()['candidates'][0]['content']['parts'])
    except (KeyError, IndexError, TypeError, ValueError):
        raise AIUnavailable('ai_invalid_response') from None
    return parse_ai_json(content, schema)
