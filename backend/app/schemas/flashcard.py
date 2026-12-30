from uuid import UUID, uuid4
from pydantic import BaseModel, ConfigDict, Field


class FlashcardBase(BaseModel):
    question: str = Field(..., description="Front of flashcard: crisp, clear recall question")
    answer: str = Field(..., description="Back of flashcard: direct, authoritative, concise answer")
    topic_tag: str | None = Field(None, description="Section or conceptual topic tag")


class FlashcardCreate(FlashcardBase):
    pass


class Flashcard(FlashcardBase):
    id: UUID = Field(default_factory=uuid4)
    study_set_id: UUID
    order_index: int = 0

    model_config = ConfigDict(from_attributes=True)


class FlashcardGenerationOutput(BaseModel):
    flashcards: list[FlashcardBase] = Field(
        ..., description="List of generated flashcard recall pairs covering all core concepts"
    )
