import asyncio
import json
import time
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from app.models.ai_responses import AnalysisAdvice, AnswerEvaluation, MentorAdvice
from app.models.interview import InterviewQuestion, InterviewSession, SubmitAnswerRequest
from app.models.mentor import ChatRequest
from app.services.ai_client import AITransport, AIUnavailable, parse_ai_json, retry_seconds
from app.services import ai_service
from app.routes import interview, mentor
from app.config import settings


class JsonTests(unittest.TestCase):
    def test_embedded_newline_is_normalized_and_validated(self):
        value = parse_ai_json('{"reply":"Hello\nLearner", "suggested_follow_ups":[]}', MentorAdvice)
        self.assertEqual(value.reply, 'Hello\nLearner')

    def test_markdown_fence_is_removed_exactly(self):
        self.assertEqual(parse_ai_json('```json\n{"reply":"Good"}\n```', MentorAdvice).reply, 'Good')

    def test_truncated_wrong_type_and_missing_fields_are_rejected(self):
        for text in ['{"reply":', '{"reply": ["bad"]}', '{}', '[]']:
            with self.subTest(text=text), self.assertRaises(AIUnavailable):
                parse_ai_json(text, MentorAdvice)

    def test_invalid_grade_not_coerced_or_saved(self):
        for score in ['7', 11, -1, True]:
            with self.subTest(score=score), self.assertRaises(AIUnavailable):
                parse_ai_json(json.dumps(dict(score=score, feedback='feedback', strengths=[], improvements=[], ideal_answer='answer')), AnswerEvaluation)

    def test_retry_after_numbers_and_http_date(self):
        self.assertEqual(retry_seconds('2.4'), 3)
        self.assertEqual(retry_seconds('NaN'), 30)
        self.assertEqual(retry_seconds('invalid'), 30)
        self.assertGreaterEqual(retry_seconds('Wed, 01 Jan 2031 00:00:00 GMT'), 1)


class TransportTests(unittest.IsolatedAsyncioTestCase):
    async def test_long_rate_limit_sets_cooldown_and_does_not_retry(self):
        calls=[]
        async def handler(request):
            calls.append(request)
            return httpx.Response(429, headers={'Retry-After':'60'})
        client=AITransport(httpx.MockTransport(handler))
        for _ in range(2):
            with self.assertRaises(AIUnavailable) as result:
                await client.request('groq','https://provider.test/chat',json={})
            self.assertEqual(result.exception.code,'ai_rate_limited')
            self.assertGreaterEqual(result.exception.retry_after,59)
        self.assertEqual(len(calls),1)

    async def test_short_rate_limit_retries_once_and_recovers(self):
        calls=[]
        async def handler(request):
            calls.append(request)
            return httpx.Response(429,headers={'Retry-After':'1'}) if len(calls)==1 else httpx.Response(200,json={'ok':True})
        client=AITransport(httpx.MockTransport(handler))
        with patch('app.services.ai_client.asyncio.sleep',new=AsyncMock()):
            response=await client.request('groq','https://provider.test/chat',json={})
        self.assertEqual(response.status_code,200)
        self.assertEqual(len(calls),2)
        self.assertNotIn('groq',client.cooldowns)

    async def test_persistent_429_has_at_most_two_attempts(self):
        calls=[]
        async def handler(request):
            calls.append(request);return httpx.Response(429,headers={'Retry-After':'1'})
        client=AITransport(httpx.MockTransport(handler))
        with patch('app.services.ai_client.asyncio.sleep',new=AsyncMock()), self.assertRaises(AIUnavailable):
            await client.request('groq','https://provider.test/chat',json={})
        self.assertEqual(len(calls),2)

    async def test_auth_and_retired_model_errors_not_retried(self):
        for status in (400,401,403,404):
            calls=[]
            async def handler(request):
                calls.append(request);return httpx.Response(status,json={'secret':'must not appear'})
            with self.subTest(status=status), self.assertRaises(AIUnavailable) as error:
                await AITransport(httpx.MockTransport(handler)).request('groq','https://provider.test/chat',json={})
            self.assertEqual(len(calls),1)
            self.assertNotIn('secret',str(error.exception))

    async def test_request_and_queue_wait_are_bounded(self):
        async def handler(request):
            await asyncio.sleep(1);return httpx.Response(200)
        start=time.monotonic()
        with patch.object(settings,'AI_REQUEST_TIMEOUT_SECONDS',.02), self.assertRaises(AIUnavailable) as error:
            await AITransport(httpx.MockTransport(handler)).request('groq','https://provider.test/chat',json={})
        self.assertEqual(error.exception.code,'ai_timeout')
        self.assertLess(time.monotonic()-start,.5)

    async def test_gemini_requests_schema_and_validates_response(self):
        from app.services import ai_client
        observed=[]
        advice={'ai_summary':'Ready to learn','priority_action_items':['Practice'],'recommended_project_ideas':['Build app']}
        async def handler(request):
            observed.append(json.loads(request.content))
            return httpx.Response(200,json={'candidates':[{'content':{'parts':[{'text':json.dumps(advice)}]}}]})
        gateway=AITransport(httpx.MockTransport(handler))
        with patch.object(ai_client,'transport',gateway),patch.object(settings,'GEMINI_API_KEY','test-key'):
            parsed=await ai_client.gemini_json('Analyze test evidence',AnalysisAdvice)
        self.assertEqual(parsed.ai_summary,'Ready to learn')
        generation=observed[0]['generationConfig']
        self.assertEqual(generation['responseMimeType'],'application/json')
        self.assertIn('ai_summary',generation['responseJsonSchema']['required'])


class AnalysisCacheTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        ai_service._advice_cache.clear()
        ai_service._analysis_lock=asyncio.Lock()

    async def test_same_evidence_coalesces_calls_and_changed_evidence_invalidates(self):
        advice=AnalysisAdvice(ai_summary='Summary',priority_action_items=['Action'],recommended_project_ideas=['Idea'])
        mock=AsyncMock(return_value=advice)
        profile={'user_id':'one','skills':[{'name':'Python'}],'projects':[]}
        with patch.object(ai_service,'gemini_json',mock):
            await asyncio.gather(*[ai_service._cached_advice(profile,'Backend','prompt') for _ in range(3)])
            self.assertEqual(mock.await_count,1)
            await ai_service._cached_advice({**profile,'skills':[{'name':'React'}]},'Backend','prompt')
            await ai_service._cached_advice({**profile,'user_id':'two'},'Backend','prompt')
            self.assertEqual(mock.await_count,3)

    async def test_unavailable_provider_does_not_poison_cache(self):
        mock=AsyncMock(side_effect=AIUnavailable('ai_rate_limited',30))
        with patch.object(ai_service,'gemini_json',mock),self.assertRaises(AIUnavailable):
            await ai_service._cached_advice({'user_id':'one'},'Backend','prompt')
        self.assertFalse(ai_service._advice_cache)


class PersistenceOnFailureTests(unittest.IsolatedAsyncioTestCase):
    async def test_failed_mentor_request_does_not_store_fake_conversation(self):
        storage=AsyncMock();storage.find_many.return_value=[]
        with patch.object(mentor,'store',storage),patch.object(mentor,'get_or_create_profile',AsyncMock(return_value={})),patch.object(mentor,'generate_mentor_reply',AsyncMock(side_effect=AIUnavailable('ai_rate_limited',30))):
            with self.assertRaises(AIUnavailable):
                await mentor.chat_with_mentor(ChatRequest(message='Test'),{'id':'one'})
        storage.insert.assert_not_awaited()

    async def test_provider_failure_does_not_create_zero_grade(self):
        session=InterviewSession(id='session',user_id='one',target_role='Backend',interview_type='technical',difficulty='entry_level',questions=[InterviewQuestion(id=1,question_text='Explain tests',topic='Tests')])
        storage=AsyncMock()
        with patch.object(interview,'get_session',AsyncMock(return_value=session)),patch.object(interview,'store',storage),patch.object(interview,'evaluate_interview_answer',AsyncMock(side_effect=AIUnavailable())):
            with self.assertRaises(AIUnavailable):
                await interview.submit_answer('session',SubmitAnswerRequest(question_id=1,user_answer='Valid answer'),{'id':'one'})
        self.assertIsNone(session.questions[0].score)
        storage.replace.assert_not_awaited()

    async def test_final_summary_retry_reuses_saved_grade(self):
        session=InterviewSession(id='session',user_id='one',target_role='Backend',interview_type='technical',difficulty='entry_level',questions=[InterviewQuestion(id=1,question_text='Explain tests',topic='Tests')])
        evaluation=AsyncMock(return_value={'score':7,'feedback':'Good','strengths':[],'improvements':[],'ideal_answer':'Reference'})
        final=AsyncMock(side_effect=[AIUnavailable('ai_rate_limited',10),{'overall_score':70,'hiring_verdict':'Hire','executive_summary':'Done'}])
        storage=AsyncMock();payload=SubmitAnswerRequest(question_id=1,user_answer='Valid answer')
        with patch.object(interview,'get_session',AsyncMock(return_value=session)),patch.object(interview,'store',storage),patch.object(interview,'evaluate_interview_answer',evaluation),patch.object(interview,'generate_final_interview_evaluation',final),patch.object(interview,'get_or_create_profile',AsyncMock(return_value={})),patch.object(interview,'sync_composite_readiness',AsyncMock()):
            with self.assertRaises(AIUnavailable):
                await interview.submit_answer('session',payload,{'id':'one'})
            self.assertEqual(session.status,'in_progress')
            self.assertEqual(storage.replace.call_args.args[2]['questions'][0]['score'],7)
            result=await interview.submit_answer('session',payload,{'id':'one'})
        self.assertEqual(result.status,'completed')
        self.assertEqual(evaluation.await_count,1)


class ApiAvailabilityTests(unittest.IsolatedAsyncioTestCase):
    async def test_unavailable_response_exposes_retry_after_without_storing_chat(self):
        from fastapi import FastAPI
        from app.main import ai_unavailable_handler
        from app.core.dependencies import get_current_user
        app=FastAPI()
        app.add_exception_handler(AIUnavailable,ai_unavailable_handler)
        app.include_router(mentor.router)
        app.dependency_overrides[get_current_user]=lambda: {'id':'one'}
        storage=AsyncMock();storage.find_many.return_value=[]
        with patch.object(mentor,'store',storage),patch.object(mentor,'get_or_create_profile',AsyncMock(return_value={})),patch.object(mentor,'generate_mentor_reply',AsyncMock(side_effect=AIUnavailable('ai_rate_limited',45))):
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app),base_url='http://test') as client:
                response=await client.post('/api/v1/mentor/chat',json={'message':'Test prompt'})
        self.assertEqual(response.status_code,503)
        self.assertEqual(response.headers['retry-after'],'45')
        self.assertEqual(response.json()['code'],'ai_rate_limited')
        self.assertIsInstance(response.json()['detail'],str)
        storage.insert.assert_not_awaited()

    async def test_mentor_appends_prompt_only_once(self):
        from app.services import mentor_service
        history=[{'role':'user','content':'Previous prompt'},{'role':'assistant','content':'Previous reply'}]
        response=MentorAdvice(reply='Live reply')
        mocked=AsyncMock(return_value=response)
        with patch.object(mentor_service,'groq_json',mocked):
            await mentor_service.generate_mentor_reply('Current prompt',{},history,'conversation','Learner')
        messages=mocked.call_args.args[0]
        self.assertEqual(sum(m['content']=='Current prompt' for m in messages),1)
        self.assertEqual(len(history),2)


if __name__=='__main__':
    unittest.main()
