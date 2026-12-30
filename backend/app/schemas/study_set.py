from datetime import datetime
from typing import Literal
from uuid import UUID, uuid4
from pydantic import BaseModel, ConfigDict, Field

StudyMethod = Literal[
    "notes",
    "flashcards",
    "quiz",
    "fill_in_blanks",
    "written_test",
    "tutor_lesson",
]


class StudySetBase(BaseModel):
    title: str
    description: str | None = None
    language: str = Field("English", min_length=2, max_length=50)


class StudySetCreate(StudySetBase):
    pass


class StudySetMasterySummary(BaseModel):
    unfamiliar: int = 0
    learning: int = 0
    familiar: int = 0
    mastered: int = 0
    total_questions: int = 0


class StudySetDetail(StudySetBase):
    id: UUID = Field(default_factory=uuid4)
    user_id: UUID
    created_at: datetime
    updated_at: datetime
    mastery: StudySetMasterySummary = Field(default_factory=StudySetMasterySummary)
    has_notes: bool = False
    has_flashcards: bool = False
    has_quiz: bool = False
    has_fill_in_blanks: bool = False
    has_written_test: bool = False
    has_tutor_lesson: bool = False

    model_config = ConfigDict(from_attributes=True)


class OnDemandGenerationRequest(BaseModel):
    study_set_id: UUID
    selected_methods: list[StudyMethod] = Field(
        ...,
        min_length=1,
        description="List of study methods selected by the student to generate",
    )
    language: str = Field("English", min_length=2, max_length=50)
