from uuid import UUID, uuid4
from typing import Literal
from pydantic import BaseModel, Field


class Analogy(BaseModel):
    concept: str
    analogy: str
    explanation: str


class TutorLessonBase(BaseModel):
    title: str
    content_markdown: str
    analogies: list[Analogy] = []
    think_about_it_prompts: list[str] = []
    summary: str


class TutorLesson(TutorLessonBase):
    id: UUID = Field(default_factory=uuid4)
    study_set_id: UUID

    class Config:
        from_attributes = True


class ChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str


class TutorChatRequest(BaseModel):
    study_set_id: UUID
    message: str
    history: list[ChatMessage] = []


class TutorChatResponse(BaseModel):
    reply: str
    follow_up_questions: list[str] = []
