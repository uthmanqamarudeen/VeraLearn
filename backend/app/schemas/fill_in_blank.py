from uuid import UUID, uuid4
from pydantic import BaseModel, ConfigDict, Field


class FillInBlankBase(BaseModel):
    prompt_with_blank: str = Field(
        ...,
        description="Sentence containing '__________' marking the target missing key terminology",
    )
    blank_answer: str = Field(
        ...,
        description="The exact word, term, or concise phrase that fills the blank",
    )
    full_sentence: str = Field(
        ...,
        description="The complete grammatically correct sentence with the blank resolved",
    )
    hint: str | None = Field(
        None,
        description="A helpful contextual hint without giving away the exact keyword",
    )
    topic_tag: str | None = Field(None, description="Topic or section tag")


class FillInBlankCreate(FillInBlankBase):
    pass


class FillInBlank(FillInBlankBase):
    id: UUID = Field(default_factory=uuid4)
    study_set_id: UUID
    order_index: int = 0

    model_config = ConfigDict(from_attributes=True)


class FillInBlankGenerationOutput(BaseModel):
    items: list[FillInBlankBase] = Field(
        ..., description="List of fill-in-the-blank active recall questions"
    )
