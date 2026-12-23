import unittest
from unittest.mock import AsyncMock, patch

import httpx
from fastapi import FastAPI

from app import database
from app.core.dependencies import get_current_user
from app.routes import mentor
from app.services import mentor_service
from app.services.ai_client import AIUnavailable
from app.models.ai_responses import MentorAdvice
from app.storage import RecordStore


class MentorGreetingTests(unittest.IsolatedAsyncioTestCase):
    async def test_greetings_work_without_provider_or_profile_facts(self):
        provider = AsyncMock(side_effect=AIUnavailable('ai_rate_limited', 60))
        for message in ['hi', 'Hii!', 'hello 👋', 'hey bro', 'hi bhai', 'Namaste', 'Good morning, PulseMentor!']:
            with self.subTest(message=message), patch.object(mentor_service, 'groq_json', provider):
                reply = await mentor_service.generate_mentor_reply(message, {}, [], 'conversation', 'Hari Sharma')
                self.assertIn('Hari', reply.reply)
                self.assertEqual(reply.conversation_id, 'conversation')
                self.assertLess(len(reply.reply), 150)
                self.assertNotIn('certification', reply.reply.lower())
        provider.assert_not_awaited()

    async def test_real_questions_with_a_greeting_still_reach_ai(self):
        provider = AsyncMock(return_value=MentorAdvice(reply='A JOIN combines rows from tables.'))
        with patch.object(mentor_service, 'groq_json', provider):
            for message in ['Hi, explain SQL joins', 'Hello, help me with Python', 'history of SQL']:
                reply = await mentor_service.generate_mentor_reply(message, {}, [], 'conversation', 'Hari')
                self.assertIn('JOIN', reply.reply)
        self.assertEqual(provider.await_count, 3)

    async def test_greeting_is_saved_and_restored_through_api(self):
        app = FastAPI()
        app.include_router(mentor.router)
        app.dependency_overrides[get_current_user] = lambda: {'id': 'greeting-test', 'full_name': 'Hari Sharma'}
        storage = RecordStore()
        provider = AsyncMock(side_effect=AIUnavailable('ai_rate_limited', 60))
        with patch.object(database, 'store', storage), patch.object(mentor, 'store', storage), patch.object(mentor_service, 'groq_json', provider):
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app), base_url='http://test') as client:
                response = await client.post('/api/v1/mentor/chat', json={'message': 'hi'})
                self.assertEqual(response.status_code, 200)
                self.assertIn('Hi Hari!', response.json()['reply'])
                latest = (await client.get('/api/v1/mentor/latest')).json()
                self.assertEqual([m['role'] for m in latest['messages']], ['user', 'assistant'])
                self.assertEqual(latest['messages'][0]['content'], 'hi')
                self.assertEqual(latest['conversation_id'], response.json()['conversation_id'])
        provider.assert_not_awaited()


if __name__ == '__main__':
    unittest.main()
