"""
OpenAI-Compatible Provider
Serves DeepSeek (V3/R1), Groq (Llama 3.3), and OpenAI (GPT-4o-mini).
"""

import json
from typing import AsyncGenerator
from openai import AsyncOpenAI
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
from .base import BaseLLMProvider
from .prompt_engine import PromptEngine


class OpenAICompatibleProvider(BaseLLMProvider):
    def __init__(self, api_key: str, model_name: str, base_url: str | None = None):
        if not api_key or not api_key.strip():
            raise ValueError("API key is required to initialize OpenAICompatibleProvider.")
        self.client = AsyncOpenAI(api_key=api_key, base_url=base_url)
        self.model_name = model_name

    async def _generate_json(self, prompt: str, schema_cls):
        schema_json = json.dumps(schema_cls.model_json_schema())
        system_content = (
            f"{PromptEngine.SYSTEM_ROLE}\n"
            f"You MUST return ONLY valid JSON matching this schema:\n{schema_json}"
        )

        response = await self.client.chat.completions.create(
            model=self.model_name,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": system_content},
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
        )
        raw_content = response.choices[0].message.content
        if not raw_content:
            raise ValueError("LLM provider returned an empty response.")
        data = json.loads(raw_content)
        return schema_cls(**data)

    async def generate_notes(
        self, content: str, title: str, language: str = "English"
    ) -> NotesArtifactBase:
        prompt = PromptEngine.notes_prompt(title, content, language)
        return await self._generate_json(prompt, NotesArtifactBase)

    async def generate_flashcards(
        self, content: str, title: str, target_count: int = 30, language: str = "English"
    ) -> FlashcardGenerationOutput:
        prompt = PromptEngine.flashcards_prompt(title, content, target_count, language)
        return await self._generate_json(prompt, FlashcardGenerationOutput)

    async def generate_quiz(
        self, content: str, title: str, target_count: int = 25, language: str = "English"
    ) -> QuizGenerationOutput:
        prompt = PromptEngine.quiz_prompt(title, content, target_count, language)
        return await self._generate_json(prompt, QuizGenerationOutput)

    async def generate_fill_in_blanks(
        self, content: str, title: str, target_count: int = 25, language: str = "English"
    ) -> FillInBlankGenerationOutput:
        prompt = PromptEngine.fill_in_blanks_prompt(title, content, target_count, language)
        return await self._generate_json(prompt, FillInBlankGenerationOutput)

    async def generate_written_test(
        self, content: str, title: str, target_count: int = 20, language: str = "English"
    ) -> WrittenTestGenerationOutput:
        prompt = PromptEngine.written_test_prompt(title, content, target_count, language)
        return await self._generate_json(prompt, WrittenTestGenerationOutput)

    async def generate_tutor_lesson(
        self, content: str, title: str, language: str = "English"
    ) -> TutorLessonBase:
        prompt = PromptEngine.tutor_lesson_prompt(title, content, language)
        return await self._generate_json(prompt, TutorLessonBase)

    async def stream_tutor_chat(
        self, context_text: str, history: list[ChatMessage], user_message: str
    ) -> AsyncGenerator[str, None]:
        messages = [
            {"role": "system", "content": PromptEngine.tutor_chat_prompt(context_text)}
        ]
        for msg in history:
            messages.append({"role": msg.role, "content": msg.content})
        messages.append({"role": "user", "content": user_message})

        stream = await self.client.chat.completions.create(
            model=self.model_name,
            messages=messages,
            stream=True,
            temperature=0.3,
        )
        async for chunk in stream:
            content = chunk.choices[0].delta.content
            if content:
                yield content

    async def evaluate_written_answer(
        self,
        question: str,
        model_answer: str,
        student_answer: str,
        rubric_keywords: list[str] | None = None,
    ) -> WrittenEvaluationResponse:
        prompt = PromptEngine.written_eval_prompt(
            question, model_answer, student_answer, rubric_keywords=rubric_keywords
        )
        return await self._generate_json(prompt, WrittenEvaluationResponse)
