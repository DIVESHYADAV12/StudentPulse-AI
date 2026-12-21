from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


class QuizQuestion(BaseModel):
    id: int
    topic: str
    question: str
    options: List[str]
    correct_index: int
    explanation: str
    fun_fact: Optional[str] = None
    user_answer_index: Optional[int] = None
    is_correct: Optional[bool] = None


class QuizQuestionPublic(BaseModel):
    id: int
    topic: str
    question: str
    options: List[str]
    user_answer_index: Optional[int] = None
    is_correct: Optional[bool] = None
    correct_index: Optional[int] = None
    explanation: Optional[str] = None
    fun_fact: Optional[str] = None


class QuizStartRequest(BaseModel):
    topic: str = Field(..., min_length=1)
    difficulty: str = "intermediate"  # beginner, intermediate, advanced
    question_count: int = Field(default=5, ge=3, le=7)


class QuizAnswerRequest(BaseModel):
    question_id: int
    selected_index: int = Field(..., ge=0, le=3)


class QuizSessionPublic(BaseModel):
    id: str
    user_id: str
    topic: str
    difficulty: str
    status: str = "in_progress"  # in_progress, completed
    questions: List[QuizQuestionPublic]
    current_index: int = 0
    correct_count: int = 0
    score_percent: float = 0.0
    xp_earned: int = 0
    current_streak: int = 0
    streak_best: int = 0
    badge_earned: Optional[str] = None
    ai_generated: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)


class QuizTopicItem(BaseModel):
    name: str
    category: str
    status: str  # "gap" | "in_profile" | "bonus"
    verified: bool = False
    best_score: Optional[float] = None
