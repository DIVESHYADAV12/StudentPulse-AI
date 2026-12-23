from pydantic import BaseModel, Field, StrictStr, model_validator
import re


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

    @model_validator(mode='after')
    def distinct_options(self):
        keys = []
        for option in self.options:
            key = re.sub(r'\s+', ' ', option.strip())
            if not key:
                raise ValueError('Quiz options must not be empty')
            # For unquoted SELECT statements, OFFSET 0 makes no semantic
            # difference. Do not alter quoted literals or identifiers.
            if re.match(r'^select\b', key, re.I) and not any(c in key for c in "'\"`"):
                key = re.sub(r'\boffset\s+0\b', '', key, flags=re.I)
                key = re.sub(r'\s+', ' ', key).strip().rstrip(';').strip().casefold()
            keys.append(key)
        if len(set(keys)) != len(keys):
            raise ValueError('Quiz options must be distinct, not equivalent queries')
        return self


class GeneratedQuiz(BaseModel):
    questions: list[GeneratedQuestion] = Field(min_length=3, max_length=7)
