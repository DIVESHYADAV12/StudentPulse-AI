from pydantic import BaseModel, Field, StrictStr


class AnalysisAdvice(BaseModel):
    ai_summary: str = Field(min_length=1)
    priority_action_items: list[StrictStr] = Field(min_length=1)
    recommended_project_ideas: list[StrictStr] = Field(min_length=1)


class MentorAdvice(BaseModel):
    reply: str = Field(min_length=1)
    suggested_follow_ups: list[StrictStr] = Field(default_factory=list)


class AnswerEvaluation(BaseModel):
    score: int = Field(ge=0, le=10)
    feedback: str = Field(min_length=1)
    strengths: list[StrictStr]
    improvements: list[StrictStr]
    ideal_answer: str = Field(min_length=1)


class FinalEvaluation(BaseModel):
    overall_score: int = Field(ge=0, le=100)
    hiring_verdict: str = Field(min_length=1)
    executive_summary: str = Field(min_length=1)
    key_strengths: list[StrictStr]
    key_improvements: list[StrictStr]
    mentor_advice: str = Field(min_length=1)


class GeneratedQuestion(BaseModel):
    topic: str = Field(min_length=1)
    question: str = Field(min_length=1)
    options: list[StrictStr] = Field(min_length=4, max_length=4)
    correct_index: int = Field(ge=0, le=3)
    explanation: str = Field(min_length=1)
    fun_fact: str | None = None


class GeneratedQuiz(BaseModel):
    questions: list[GeneratedQuestion] = Field(min_length=3, max_length=7)
