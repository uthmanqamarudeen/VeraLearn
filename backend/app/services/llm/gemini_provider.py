"""
Google Gemini Provider
Implements BaseLLMProvider with JSON mode and streaming tutor chat.
"""

import json
from typing import AsyncGenerator
import google.generativeai as genai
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


class GeminiProvider(BaseLLMProvider):
    def __init__(self, api_key: str, model_name: str = "gemini-2.5-flash"):
        if not api_key or not api_key.strip():
            raise ValueError("GEMINI_API_KEY is required to initialize GeminiProvider.")
        self.api_key = api_key
        self.model_name = model_name
        genai.configure(api_key=api_key)

    async def _generate_json(self, prompt: str, schema_cls):
        schema_json = json.dumps(schema_cls.model_json_schema())
        full_prompt = (
            f"{prompt}\n\n"
            f"IMPORTANT: You MUST respond ONLY with a valid JSON object matching this schema:\n"
            f"{schema_json}\n"
            f"Do NOT include any markdown codeblocks or text outside the JSON object."
        )
        model = genai.GenerativeModel(
            model_name=self.model_name,
            system_instruction=PromptEngine.SYSTEM_ROLE,
            generation_config={
                "response_mime_type": "application/json",
                "temperature": 0.2,
            },
        )
        response = await model.generate_content_async(full_prompt)
        text = response.text.strip()
        # Clean any accidental markdown fences if returned
        if text.startswith("```json"):
            text = text[7:]
        if text.startswith("```"):
            text = text[3:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()

        data = json.loads(text)
        return schema_cls(**data)

    async def generate_notes(
        self, content: str, title: str, language: str = "English"
    ) -> NotesArtifactBase:
        prompt = PromptEngine.notes_prompt(title=title, content=content, language=language)
        return await self._generate_json(prompt, NotesArtifactBase)

    async def generate_flashcards(
        self, content: str, title: str, target_count: int = 30, language: str = "English"
    ) -> FlashcardGenerationOutput:
        prompt = PromptEngine.flashcards_prompt(
            title=title, content=content, count=target_count, language=language
        )
        return await self._generate_json(prompt, FlashcardGenerationOutput)

    async def generate_quiz(
        self, content: str, title: str, target_count: int = 25, language: str = "English"
    ) -> QuizGenerationOutput:
        prompt = PromptEngine.quiz_prompt(
            title=title, content=content, count=target_count, language=language
        )
        return await self._generate_json(prompt, QuizGenerationOutput)

    async def generate_fill_in_blanks(
        self, content: str, title: str, target_count: int = 25, language: str = "English"
    ) -> FillInBlankGenerationOutput:
        prompt = PromptEngine.fill_in_blanks_prompt(
            title=title, content=content, count=target_count, language=language
        )
        return await self._generate_json(prompt, FillInBlankGenerationOutput)

    async def generate_written_test(
        self, content: str, title: str, target_count: int = 20, language: str = "English"
    ) -> WrittenTestGenerationOutput:
        prompt = PromptEngine.written_test_prompt(
            title=title, content=content, count=target_count, language=language
        )
        return await self._generate_json(prompt, WrittenTestGenerationOutput)

    async def generate_tutor_lesson(
        self, content: str, title: str, language: str = "English"
    ) -> TutorLessonBase:
        prompt = PromptEngine.tutor_lesson_prompt(title=title, content=content, language=language)
        return await self._generate_json(prompt, TutorLessonBase)

    async def stream_tutor_chat(
        self, context_text: str, history: list[ChatMessage], user_message: str
    ) -> AsyncGenerator[str, None]:
        system_instruction = PromptEngine.tutor_chat_prompt(context_text)
        model = genai.GenerativeModel(
            model_name=self.model_name,
            system_instruction=system_instruction,
        )

        chat_history = []
        for msg in history:
            role = "user" if msg.role == "user" else "model"
            chat_history.append({"role": role, "parts": [msg.content]})

        chat = model.start_chat(history=chat_history)
        response = await chat.send_message_async(user_message, stream=True)

        async for chunk in response:
            if chunk.text:
                yield chunk.text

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
