from uuid import UUID, uuid4
from pydantic import BaseModel, ConfigDict, Field


class QuizQuestionBase(BaseModel):
    question: str = Field(..., description="Multiple choice inquiry testing conceptual understanding")
    options: list[str] = Field(
        ...,
        min_length=4,
        max_length=4,
        description="Exactly 4 distinct, plausible options (1 correct, 3 plausible distractors)",
    )
    correct_option_index: int = Field(
        ...,
        ge=0,
        le=3,
        description="Index of the correct answer (0 for A, 1 for B, 2 for C, 3 for D)",
    )
    explanation: str = Field(
        ...,
        description="Pedagogical explanation detailing why the answer is correct and providing context",
    )
    topic_tag: str | None = Field(None, description="Topic or section tag")


class QuizQuestionCreate(QuizQuestionBase):
    pass


class QuizQuestion(QuizQuestionBase):
    id: UUID = Field(default_factory=uuid4)
    study_set_id: UUID
    order_index: int = 0

    model_config = ConfigDict(from_attributes=True)


class QuizGenerationOutput(BaseModel):
    questions: list[QuizQuestionBase] = Field(
        ..., description="Curriculum-grade multiple choice questions with plausible distractors"
    )
