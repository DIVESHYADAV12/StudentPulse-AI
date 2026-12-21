from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from app.models.interview import (
    InterviewSession, 
    InterviewSessionCreate, 
    SubmitAnswerRequest
)
from app.core.dependencies import get_current_user
from app.database import store, get_or_create_profile
from app.services.readiness_service import sync_composite_readiness
from app.services.interview_service import (
    create_interview_session, 
    evaluate_interview_answer,
    generate_final_interview_evaluation
)
from app.config import settings
from app.services.ai_client import AIUnavailable, transport
from typing import Dict, Any, List
import logging

logger = logging.getLogger("studentpulse.interview")

router = APIRouter(prefix="/api/v1/interview", tags=["AI Mock Interviewer"])

@router.post("/start", response_model=InterviewSession)
async def start_interview(
    payload: InterviewSessionCreate,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    profile = await get_or_create_profile(current_user["id"])
    session = await create_interview_session(current_user["id"], payload, profile=profile)
    session_dict = session.model_dump()

    await store.insert("mock_interviews", session_dict)

    return session

@router.get("/{session_id}", response_model=InterviewSession)
async def get_session(
    session_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    doc = await store.find_one("mock_interviews", {"id": session_id, "user_id": current_user["id"]})
    if doc:
        return InterviewSession(**doc)

    raise HTTPException(status_code=404, detail="Interview session not found")

@router.post("/{session_id}/submit-answer", response_model=InterviewSession)
async def submit_answer(
    session_id: str,
    payload: SubmitAnswerRequest,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    session = await get_session(session_id, current_user)
    
    # Locate question
    target_q = None
    for q in session.questions:
        if q.id == payload.question_id:
            target_q = q
            break

    if not target_q:
        raise HTTPException(status_code=404, detail="Question ID not found in session")

    if session.status == "completed" and target_q.user_answer == payload.user_answer:
        return session

    # Reuse an accepted grade if only the final AI summary failed previously.
    if target_q.score is None or target_q.user_answer != payload.user_answer:
        evaluation = await evaluate_interview_answer(
            question_text=target_q.question_text,
            user_answer=payload.user_answer,
            topic=target_q.topic,
            target_role=session.target_role,
            ideal_ref=target_q.ideal_answer,
        )
        target_q.user_answer = payload.user_answer
        target_q.score = evaluation["score"]
        target_q.feedback = evaluation["feedback"]
        target_q.strengths = evaluation.get("strengths", [])
        target_q.improvements = evaluation.get("improvements", [])
        target_q.ideal_answer = evaluation.get("ideal_answer")

    # Check if all questions are answered
    answered_scores = [q.score for q in session.questions if q.score is not None]
    if len(answered_scores) == len(session.questions):
        session.status = "completed"
        profile = await get_or_create_profile(current_user["id"])

        # Generate deeply personalized Groq AI Evaluation & Experienced Mentor Suggestions
        try:
            final_eval = await generate_final_interview_evaluation(session, profile)
        except AIUnavailable:
            session.status = "in_progress"
            await store.replace("mock_interviews", {"id": session_id, "user_id": current_user["id"]}, session.model_dump())
            raise
        session.overall_score = final_eval.get("overall_score", int((sum(answered_scores) / len(answered_scores)) * 10))
        session.hiring_verdict = final_eval.get("hiring_verdict", "Hire" if session.overall_score >= 70 else "Needs Development")
        session.summary_feedback = final_eval.get("executive_summary")
        session.key_strengths = final_eval.get("key_strengths", [])
        session.key_improvements = final_eval.get("key_improvements", [])
        session.mentor_advice = final_eval.get("mentor_advice")

    # Save update first so completed interview is included in composite readiness
    session_dict = session.model_dump()
    await store.replace("mock_interviews", {"id": session_id, "user_id": current_user["id"]}, session_dict)

    if session.status == "completed":
        profile = await get_or_create_profile(current_user["id"])
        await sync_composite_readiness(current_user["id"], profile)

    return session

@router.get("/user/history", response_model=List[InterviewSession])
async def get_interview_history(current_user: Dict[str, Any] = Depends(get_current_user)):
    user_id = current_user["id"]
    docs = await store.find_many("mock_interviews", {"user_id": user_id}, sort="created_at", descending=True)
    return [InterviewSession(**doc) for doc in docs]


@router.post("/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """Transcribe speech asynchronously with the same bounded provider policy."""
    if not settings.GROQ_API_KEY:
        raise AIUnavailable('ai_not_configured')
    audio_bytes = await audio.read()
    if len(audio_bytes) < 100:
        raise HTTPException(status_code=400, detail="Audio file is too small or empty")
    response = await transport.request(
        'groq_audio', 'https://api.groq.com/openai/v1/audio/transcriptions',
        headers={"Authorization": "Bearer " + settings.GROQ_API_KEY},
        files={"file": (audio.filename or "speech.webm", audio_bytes, audio.content_type or "audio/webm")},
        data={"model": "whisper-large-v3", "language": "en", "response_format": "json"},
    )
    try:
        text = response.json()["text"]
        if not isinstance(text, str):
            raise ValueError("Invalid transcript")
    except (ValueError, KeyError, TypeError):
        raise AIUnavailable('ai_invalid_response') from None
    return {"text": text.strip()}
