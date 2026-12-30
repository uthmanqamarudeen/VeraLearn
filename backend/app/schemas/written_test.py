from uuid import UUID, uuid4
from pydantic import BaseModel, ConfigDict, Field


class WrittenQuestionBase(BaseModel):
    prompt: str = Field(
        ...,
        description="Descriptive, comparative, or analytical open-ended question",
    )
    model_answer: str = Field(
        ...,
        description="Comprehensive, authoritative model answer providing the standard response",
    )
    explanation: str = Field(
        ...,
        description="Pedagogical explanation providing deeper context and rationale",
    )
    rubric_keywords: list[str] = Field(
        default_factory=list,
        description="Key terms and concepts required for full credit in grading",
    )
    topic_tag: str | None = Field(None, description="Topic or section tag")


class WrittenQuestionCreate(WrittenQuestionBase):
    pass


class WrittenQuestion(WrittenQuestionBase):
    id: UUID = Field(default_factory=uuid4)
    study_set_id: UUID
    order_index: int = 0

    model_config = ConfigDict(from_attributes=True)


class WrittenEvaluationRequest(BaseModel):
    question_prompt: str = Field(..., min_length=1, max_length=4000)
    model_answer: str = Field(..., min_length=1, max_length=6000)
    rubric_keywords: list[str] = Field(default_factory=list, max_length=25)
    student_response: str = Field(..., min_length=1, max_length=10000)


class WrittenEvaluationResponse(BaseModel):
    score_percentage: int = Field(..., ge=0, le=100)
    feedback: str
    strengths: list[str]
    missing_key_points: list[str]
    is_correct_or_passing: bool


class WrittenTestGenerationOutput(BaseModel):
    questions: list[WrittenQuestionBase] = Field(
        ..., description="Curriculum-grade written/short-answer test questions"
    )
