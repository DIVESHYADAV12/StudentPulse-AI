import asyncio
import json
import time
import unittest
from unittest.mock import AsyncMock, patch

import httpx

from app.config import settings
from app.models.ai_responses import MentorAdvice
from app.services import ai_client, mentor_service as mentor
from app.services.ai_client import AITransport, AIUnavailable


class MentorFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def test_primary_uses_plain_text_without_json_mode(self):
        requests = []

        async def handler(request):
            requests.append(json.loads(request.content))
            return httpx.Response(200, json={'choices': [{'finish_reason': 'stop', 'message': {'content': 'A JOIN combines rows.\n```sql\nSELECT * FROM a JOIN b ON a.id = b.id;\n```'}}]})

        gateway = AITransport(httpx.MockTransport(handler))
        fallback = AsyncMock()
        with patch.object(ai_client, 'transport', gateway), patch.object(settings, 'GROQ_API_KEY', 'test-key'), patch.object(mentor, 'gemini_json', fallback):
            reply = await mentor.generate_mentor_reply('Explain SQL joins with a simple example', {}, [], 'test', 'Hari')
        self.assertIn('SELECT', reply.reply)
        self.assertNotIn('response_format', requests[0])
        fallback.assert_not_awaited()

    async def test_failed_primary_automatically_uses_gemini_with_context(self):
        for code in ['ai_provider_error', 'ai_rate_limited', 'ai_invalid_response', 'ai_timeout', 'ai_not_configured']:
            fallback = AsyncMock(return_value=MentorAdvice(reply='An INNER JOIN returns matching rows.'))
            with self.subTest(code=code), patch.object(mentor, 'groq_text', AsyncMock(side_effect=AIUnavailable(code, 30))), patch.object(mentor, 'gemini_json', fallback):
                reply = await mentor.generate_mentor_reply('Show an example', {}, [{'role': 'user', 'content': 'I use PostgreSQL'}], 'test', 'Hari')
                self.assertIn('INNER JOIN', reply.reply)
                fallback.assert_awaited_once()
                prompt = fallback.call_args.args[0]
                self.assertIn('I use PostgreSQL', prompt)
                self.assertEqual(prompt.count('Show an example'), 1)
                self.assertNotIn('Do not wrap your answer in a JSON object', prompt)

    async def test_slow_primary_is_cancelled_before_fallback(self):
        async def slow_primary(*args, **kwargs):
            await asyncio.sleep(5)

        start = time.monotonic()
        with patch.object(mentor, 'MENTOR_PROVIDER_TIMEOUT', .02), patch.object(mentor, 'groq_text', slow_primary), patch.object(mentor, 'gemini_json', AsyncMock(return_value=MentorAdvice(reply='Recovered'))):
            reply = await mentor.generate_mentor_reply('Explain a JOIN', {}, [], 'test')
        self.assertEqual(reply.reply, 'Recovered')
        self.assertLess(time.monotonic() - start, .5)

    async def test_both_providers_failed_remains_a_real_failure(self):
        with patch.object(mentor, 'groq_text', AsyncMock(side_effect=AIUnavailable('ai_provider_error'))), patch.object(mentor, 'gemini_json', AsyncMock(side_effect=AIUnavailable('ai_rate_limited', 20))):
            with self.assertRaises(AIUnavailable) as error:
                await mentor.generate_mentor_reply('Explain a JOIN', {}, [], 'test')
        self.assertEqual(error.exception.code, 'ai_rate_limited')

    async def test_fallback_wait_is_also_bounded(self):
        async def slow_fallback(*args, **kwargs):
            await asyncio.sleep(5)

        with patch.object(mentor, 'MENTOR_PROVIDER_TIMEOUT', .02), patch.object(mentor, 'groq_text', AsyncMock(side_effect=AIUnavailable())), patch.object(mentor, 'gemini_json', slow_fallback):
            with self.assertRaises(AIUnavailable) as error:
                await mentor.generate_mentor_reply('Explain a JOIN', {}, [], 'test')
        self.assertEqual(error.exception.code, 'ai_timeout')


if __name__ == '__main__':
    unittest.main()
