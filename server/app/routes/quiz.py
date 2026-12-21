from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any, List
from datetime import datetime
import uuid
from app.core.dependencies import get_current_user
from app.database import get_or_create_profile, store
from app.models.quiz import (
    QuizStartRequest,
    QuizAnswerRequest,
    QuizSessionPublic,
    QuizTopicItem,
)
from app.services.benchmark_service import get_benchmark_by_title_or_id
from app.services.quiz_service import (
    generate_quiz_questions,
    to_public_session,
    compute_quiz_badge,
)

router = APIRouter(prefix="/api/v1/quiz", tags=["AI Skill Quizzes"])


async def _get_user_quiz_history_docs(user_id: str) -> List[Dict[str, Any]]:
    return await store.find_many("quiz_sessions", {"user_id": user_id}, sort="created_at", descending=True)


@router.get("/topics")
async def get_quiz_topics(current_user: Dict[str, Any] = Depends(get_current_user)):
    profile = await get_or_create_profile(current_user["id"])
    target_role = (profile.get("target_roles") or ["Full-Stack Developer"])[0]
    benchmark = get_benchmark_by_title_or_id(target_role)

    history_docs = await _get_user_quiz_history_docs(current_user["id"])
    best_scores: Dict[str, float] = {}
    total_xp = 0
    best_streak = 0
    completed_count = 0

    for doc in history_docs:
        total_xp += int(doc.get("xp_earned", 0))
        best_streak = max(best_streak, int(doc.get("streak_best", 0)))
        if doc.get("status") == "completed":
            completed_count += 1
            t_key = doc.get("topic", "").lower()
            best_scores[t_key] = max(best_scores.get(t_key, 0.0), float(doc.get("score_percent", 0.0)))

    student_skill_names = {s.get("name", "").strip().lower() for s in profile.get("skills", [])}
    topics: List[QuizTopicItem] = []
    seen = set()

    # 1. Missing role skills first (Gap Targets)
    for req in benchmark.core_skills:
        low = req.name.lower()
        if low not in student_skill_names and low not in seen:
            seen.add(low)
            best = best_scores.get(low)
            topics.append(
                QuizTopicItem(
                    name=req.name,
                    category=req.category,
                    status="gap",
                    verified=bool(best is not None and best >= 70.0),
                    best_score=best,
                )
            )

    # 2. Skills already in student's profile
    for s in profile.get("skills", []):
        name = s.get("name", "").strip()
        low = name.lower()
        if name and low not in seen:
            seen.add(low)
            best = best_scores.get(low)
            topics.append(
                QuizTopicItem(
                    name=name,
                    category=s.get("category", "languages"),
                    status="in_profile",
                    verified=bool(best is not None and best >= 70.0),
                    best_score=best,
                )
            )

    # 3. Fun Surprise Mix + extra classics
    for extra in ["Surprise Mix", "Docker", "Git", "SQL", "React", "Python"]:
        low = extra.lower()
        if low not in seen:
            seen.add(low)
            best = best_scores.get(low)
            topics.append(
                QuizTopicItem(
                    name=extra,
                    category="bonus",
                    status="bonus",
                    verified=bool(best is not None and best >= 70.0),
                    best_score=best,
                )
            )

    return {
        "target_role": target_role,
        "stats": {
            "total_xp": total_xp,
            "completed_quizzes": completed_count,
            "best_streak": best_streak,
        },
        "topics": topics,
    }


@router.post("/start", response_model=QuizSessionPublic)
async def start_quiz(
    payload: QuizStartRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    profile = await get_or_create_profile(current_user["id"])
    target_role = (profile.get("target_roles") or ["Full-Stack Developer"])[0]

    questions, ai_generated = await generate_quiz_questions(
        topic=payload.topic.strip(),
        difficulty=payload.difficulty,
        question_count=payload.question_count,
        target_role=target_role,
    )

    session_id = str(uuid.uuid4())[:8]
    session_doc = {
        "id": session_id,
        "user_id": current_user["id"],
        "topic": payload.topic.strip(),
        "difficulty": payload.difficulty,
        "status": "in_progress",
        "questions": [q.model_dump() for q in questions],
        "current_index": 0,
        "correct_count": 0,
        "score_percent": 0.0,
        "xp_earned": 0,
        "current_streak": 0,
        "streak_best": 0,
        "badge_earned": None,
        "ai_generated": ai_generated,
        "created_at": datetime.utcnow(),
    }

    await store.insert("quiz_sessions", session_doc)

    return to_public_session(session_doc)


@router.post("/{session_id}/answer", response_model=QuizSessionPublic)
async def submit_quiz_answer(
    session_id: str,
    payload: QuizAnswerRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    session_doc = await store.find_one("quiz_sessions", {"id": session_id, "user_id": current_user["id"]})

    if not session_doc:
        raise HTTPException(status_code=404, detail="Quiz session not found")

    questions = session_doc.get("questions", [])
    target_q = next((q for q in questions if q["id"] == payload.question_id), None)
    if not target_q:
        raise HTTPException(status_code=404, detail="Question not found in quiz")

    # Only score once per question
    if target_q.get("user_answer_index") is None:
        is_correct = payload.selected_index == target_q["correct_index"]
        target_q["user_answer_index"] = payload.selected_index
        target_q["is_correct"] = is_correct

        if is_correct:
            session_doc["correct_count"] = int(session_doc.get("correct_count", 0)) + 1
            session_doc["current_streak"] = int(session_doc.get("current_streak", 0)) + 1
            session_doc["streak_best"] = max(
                int(session_doc.get("streak_best", 0)),
                session_doc["current_streak"],
            )
            # Base 20 XP + 5 XP streak bonus per combo
            combo_bonus = max(0, session_doc["current_streak"] - 1) * 5
            session_doc["xp_earned"] = int(session_doc.get("xp_earned", 0)) + 20 + combo_bonus
        else:
            session_doc["current_streak"] = 0
            # Participation XP
            session_doc["xp_earned"] = int(session_doc.get("xp_earned", 0)) + 5

    answered_count = sum(1 for q in questions if q.get("user_answer_index") is not None)
    total_count = len(questions)
    session_doc["current_index"] = min(answered_count, max(total_count - 1, 0))
    session_doc["score_percent"] = (
        round((session_doc["correct_count"] / total_count) * 100, 1) if total_count > 0 else 0.0
    )

    if answered_count == total_count:
        session_doc["status"] = "completed"
        session_doc["badge_earned"] = compute_quiz_badge(
            session_doc["score_percent"],
            session_doc.get("streak_best", 0),
        )

    await store.replace("quiz_sessions", {"id": session_id, "user_id": current_user["id"]}, session_doc)

    return to_public_session(session_doc)


@router.get("/history", response_model=List[QuizSessionPublic])
async def get_quiz_history(current_user: Dict[str, Any] = Depends(get_current_user)):
    docs = await _get_user_quiz_history_docs(current_user["id"])
    return [to_public_session(d) for d in docs[:10]]
