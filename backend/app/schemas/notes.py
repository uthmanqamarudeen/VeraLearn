from uuid import UUID, uuid4
from pydantic import BaseModel, ConfigDict, Field


class KeyTerm(BaseModel):
    term: str
    definition: str


class NoteSection(BaseModel):
    heading: str
    subheading: str | None = None
    bullet_points: list[str] = []
    key_terms: list[KeyTerm] = []


class NotesArtifactBase(BaseModel):
    title: str = Field(..., description="Comprehensive title of the study notes")
    sections: list[NoteSection] = Field(
        ..., description="Hierarchical breakdown of topics and concepts"
    )
    content_markdown: str = Field(
        ..., description="Complete, beautifully formatted markdown notes"
    )


class NotesArtifact(NotesArtifactBase):
    id: UUID = Field(default_factory=uuid4)
    study_set_id: UUID

    model_config = ConfigDict(from_attributes=True)
