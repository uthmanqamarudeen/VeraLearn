"""
Abstract Base Class for LLM Providers
Defines standard interface for structured generation across all study modalities.
"""

from abc import ABC, abstractmethod
from typing import AsyncGenerator
from ...schemas import (
    NotesArtifactBase,
    FlashcardGenerationOutput,
    QuizGenerationOutput,
    FillInBlankGenerationOutput,
    WrittenTestGenerationOutput,
    WrittenEvaluationResponse,
    TutorLessonBase,
    ChatMessage,
)


class BaseLLMProvider(ABC):
    """Universal interface implemented by Gemini, DeepSeek, OpenAI, and Groq."""

    @abstractmethod
    async def generate_notes(
        self, content: str, title: str, language: str = "English"
    ) -> NotesArtifactBase:
        """Generate structured hierarchical notes with key terms and summaries."""
        pass

    @abstractmethod
    async def generate_flashcards(
        self, content: str, title: str, target_count: int = 30, language: str = "English"
    ) -> FlashcardGenerationOutput:
        """Generate atomic front/back recall flashcard pairs."""
        pass

    @abstractmethod
    async def generate_quiz(
        self, content: str, title: str, target_count: int = 25, language: str = "English"
    ) -> QuizGenerationOutput:
        """Generate 4-option MCQs with plausible distractors and explanations."""
        pass

    @abstractmethod
    async def generate_fill_in_blanks(
        self, content: str, title: str, target_count: int = 25, language: str = "English"
    ) -> FillInBlankGenerationOutput:
        """Generate cloze-deletion questions targeting key technical terms."""
        pass

    @abstractmethod
    async def generate_written_test(
        self, content: str, title: str, target_count: int = 20, language: str = "English"
    ) -> WrittenTestGenerationOutput:
        """Generate conceptual open-ended questions with authoritative model answers."""
        pass

    @abstractmethod
    async def generate_tutor_lesson(
        self, content: str, title: str, language: str = "English"
    ) -> TutorLessonBase:
        """Generate instructional lesson with real-world analogies and reflective prompts."""
        pass

    @abstractmethod
    async def stream_tutor_chat(
        self, context_text: str, history: list[ChatMessage], user_message: str
    ) -> AsyncGenerator[str, None]:
        """Stream conversational tutor explanations strictly grounded in course material."""
        pass

    @abstractmethod
    async def evaluate_written_answer(
        self,
        question: str,
        model_answer: str,
        student_answer: str,
        rubric_keywords: list[str] | None = None,
    ) -> WrittenEvaluationResponse:
        """Grade student written response against model answer and provide feedback."""
        pass
