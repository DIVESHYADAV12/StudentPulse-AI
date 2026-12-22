import unittest
from unittest.mock import AsyncMock, patch
from app.models.interview import InterviewSessionCreate
from app.models.ai_responses import AnswerEvaluation, MentorAdvice
from app.services import interview_service as interview, mentor_service as mentor


class InterviewRelevanceTests(unittest.IsolatedAsyncioTestCase):
    async def test_five_questions_stay_in_selected_specialty(self):
        for role in ['Data Scientist', 'Frontend Developer', 'Backend Developer', 'Full-Stack Developer', 'DevOps Engineer']:
            with self.subTest(role=role):
                session = await interview.create_interview_session('test', InterviewSessionCreate(target_role=role, question_count=5))
                allowed = {q['question'] for q in interview.CURATED_QUESTIONS['technical'] if q['role'] == role}
                self.assertEqual(len(session.questions), 5)
                self.assertEqual(len({q.question_text for q in session.questions}), 5)
                self.assertTrue(all(q.question_text in allowed for q in session.questions))

    async def test_unknown_role_does_not_receive_another_specialtys_questions(self):
        session = await interview.create_interview_session('test', InterviewSessionCreate(target_role='Data Analyst', question_count=5))
        self.assertEqual(len(session.questions), 5)
        self.assertFalse(any('Docker' in q.question_text or 'React' in q.question_text for q in session.questions))

    async def test_data_science_project_question_does_not_require_web_scaling(self):
        session = await interview.create_interview_session('test', InterviewSessionCreate(target_role='Data Scientist', question_count=5), {'projects':[{'title':'Web App','tech_stack':['JavaScript']}]})
        question = session.questions[0].question_text
        self.assertIn('If it is not a data science project', question)
        self.assertNotIn('10x traffic', question)
        self.assertEqual(len(session.questions), 5)

    async def test_behavioral_round_has_five_unique_behavioral_questions(self):
        session = await interview.create_interview_session('test', InterviewSessionCreate(target_role='Data Scientist', interview_type='behavioral', question_count=5))
        self.assertEqual(len({q.question_text for q in session.questions}), 5)
        self.assertFalse(any(q.topic == 'Machine Learning Validation' for q in session.questions))

    async def test_valid_technical_answer_reaches_provider_and_partial_stack_is_marked(self):
        answer = 'React sends JSON to FastAPI. PostgreSQL stores records. Asynchronous API requests use bounded timeouts and JWT authentication.'
        value = AnswerEvaluation(score=8, feedback='Clear explanation', strengths=['Data flow'], improvements=['More detail'], ideal_answer='A possible approach')
        provider = AsyncMock(return_value=value)
        question = interview._build_project_question({'title':'StudentPulse','tech_stack':['JavaScript','PostgreSQL']}, 'Full-Stack Developer','entry_level')
        self.assertIn('may be incomplete', question['question'])
        with patch.object(interview,'groq_json',provider):
            result = await interview.evaluate_interview_answer(question['question'], answer, question['topic'], 'Full-Stack Developer',question['ideal'])
        self.assertEqual(result['score'],8)
        provider.assert_awaited_once()
        self.assertIn('does NOT establish a Node.js backend',provider.call_args.args[0][0]['content'])


class SpamTests(unittest.TestCase):
    def test_real_prose_acronyms_code_and_short_answers_are_not_spam(self):
        for text in ['Asynchronous PostgreSQL requests use JWT authentication.', 'SQL', 'O(n)', 'return x * x', 'A property holds for all tested values.', 'Use .... to indicate an omission, then continue the explanation.', 'Mujhe SQL joins samjhao']:
            with self.subTest(text=text):
                self.assertFalse(interview.is_gibberish_or_spam(text))

    def test_obvious_filler_is_rejected(self):
        for text in ['', '.....', 'aaaaaaaa', 'asdfasdfasdf','asdf qwer zxcv', 'idk']:
            with self.subTest(text=text):
                self.assertTrue(interview.is_gibberish_or_spam(text))


class MentorRelevanceTests(unittest.IsolatedAsyncioTestCase):
    async def test_missing_profile_stays_unknown_and_question_history_is_preserved(self):
        provider = AsyncMock(return_value=MentorAdvice(reply='A JOIN combines rows.'))
        with patch.object(mentor,'groq_json',provider):
            await mentor.generate_mentor_reply('Explain JOIN in one line', {'education':None}, [{'role':'user','content':'I use PostgreSQL'}], 'test','Hari Sharma')
        messages = provider.call_args.args[0]
        self.assertEqual(messages[-1]['content'],'Explain JOIN in one line')
        self.assertEqual(messages[-2]['content'],'I use PostgreSQL')
        self.assertIn('Degree: Not recorded',messages[0]['content'])
        self.assertNotIn('Grad 2026',messages[0]['content'])
        self.assertIn('Only provide a roadmap, resources, tools or certifications when requested',messages[0]['content'])


if __name__ == '__main__':
    unittest.main()
