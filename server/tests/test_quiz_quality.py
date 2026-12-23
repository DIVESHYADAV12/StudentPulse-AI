import json
import unittest
from unittest.mock import patch

import httpx
from pydantic import ValidationError

from app.config import settings
from app.models.ai_responses import GeneratedQuestion
from app.services import ai_client, quiz_service
from app.services.ai_client import AITransport


def question(options):
    return dict(topic='SQL', question='Choose a query.', options=options, correct_index=0, explanation='Explanation')


class QuizQualityTests(unittest.IsolatedAsyncioTestCase):
    async def test_equivalent_offset_zero_options_are_rejected(self):
        options = ['SELECT * FROM posts ORDER BY created_at DESC LIMIT 20',
                   'SELECT * FROM posts ORDER BY created_at DESC OFFSET 0 LIMIT 20',
                   'SELECT * FROM posts LIMIT 10', 'SELECT COUNT(*) FROM posts']
        with self.assertRaises(ValidationError):
            GeneratedQuestion(**question(options))

    async def test_duplicate_and_empty_choices_are_rejected(self):
        for options in [['JOIN', ' JOIN ', 'WHERE', 'LIMIT'], [' ', 'JOIN', 'WHERE', 'LIMIT']]:
            with self.subTest(options=options), self.assertRaises(ValidationError):
                GeneratedQuestion(**question(options))

    async def test_quoted_values_are_not_normalized_into_equivalent_queries(self):
        options = ["SELECT 'A'", "SELECT 'a'", "SELECT 'offset 0'", "SELECT 'offset 1'"]
        self.assertEqual(GeneratedQuestion(**question(options)).options, options)

    async def test_invalid_ai_choices_use_explicit_curated_fallback(self):
        options = ['SELECT * FROM posts LIMIT 20', 'SELECT * FROM posts LIMIT 20 OFFSET 0',
                   'SELECT * FROM posts LIMIT 10', 'SELECT COUNT(*) FROM posts']
        payload = {'questions': [question(options) for _ in range(3)]}

        async def handler(request):
            return httpx.Response(200, json={'choices': [{'message': {'content': json.dumps(payload)}}]})

        gateway = AITransport(httpx.MockTransport(handler))
        with patch.object(ai_client, 'transport', gateway), patch.object(settings, 'GROQ_API_KEY', 'test-key'):
            questions, ai_generated = await quiz_service.generate_quiz_questions('SQL', 'beginner', 3, 'Data Scientist')
        self.assertFalse(ai_generated)
        self.assertEqual(len(questions), 3)
        for item in questions:
            self.assertEqual(len(set(item.options)), 4)
            self.assertTrue(item.explanation)


if __name__ == '__main__':
    unittest.main()
