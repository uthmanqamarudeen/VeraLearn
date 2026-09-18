"""
Google Gemini 1.5 Flash Provider
Implements BaseLLMProvider with native structured JSON output and streaming tutor chat.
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
    def __init__(self, api_key: str, model_name: str = "gemini-1.5-flash"):
        self.api_key = api_key
        self.model_name = model_name
        genai.configure(api_key=api_key)

    def _get_model(self, response_schema=None):
        generation_config = {}
        if response_schema:
            generation_config["response_mime_type"] = "application/json"
            generation_config["response_schema"] = response_schema
        return genai.GenerativeModel(
            model_name=self.model_name,
            system_instruction=PromptEngine.SYSTEM_ROLE,
            generation_config=generation_config,
        )

    async def generate_notes(
        self, content: str, title: str, language: str = "English"
    ) -> NotesArtifactBase:
        prompt = PromptEngine.notes_prompt(title=title, content=content, language=language)
        model = self._get_model(response_schema=NotesArtifactBase)
        response = await model.generate_content_async(prompt)
        data = json.loads(response.text)
        return NotesArtifactBase(**data)

    async def generate_flashcards(
        self, content: str, title: str, target_count: int = 30, language: str = "English"
    ) -> FlashcardGenerationOutput:
        prompt = PromptEngine.flashcards_prompt(
            title=title, content=content, count=target_count, language=language
        )
        model = self._get_model(response_schema=FlashcardGenerationOutput)
        response = await model.generate_content_async(prompt)
        data = json.loads(response.text)
        return FlashcardGenerationOutput(**data)

    async def generate_quiz(
        self, content: str, title: str, target_count: int = 25, language: str = "English"
    ) -> QuizGenerationOutput:
        prompt = PromptEngine.quiz_prompt(
            title=title, content=content, count=target_count, language=language
        )
        model = self._get_model(response_schema=QuizGenerationOutput)
        response = await model.generate_content_async(prompt)
        data = json.loads(response.text)
        return QuizGenerationOutput(**data)

    async def generate_fill_in_blanks(
        self, content: str, title: str, target_count: int = 25, language: str = "English"
    ) -> FillInBlankGenerationOutput:
        prompt = PromptEngine.fill_in_blanks_prompt(
            title=title, content=content, count=target_count, language=language
        )
        model = self._get_model(response_schema=FillInBlankGenerationOutput)
        response = await model.generate_content_async(prompt)
        data = json.loads(response.text)
        return FillInBlankGenerationOutput(**data)

    async def generate_written_test(
        self, content: str, title: str, target_count: int = 20, language: str = "English"
    ) -> WrittenTestGenerationOutput:
        prompt = PromptEngine.written_test_prompt(
            title=title, content=content, count=target_count, language=language
        )
        model = self._get_model(response_schema=WrittenTestGenerationOutput)
        response = await model.generate_content_async(prompt)
        data = json.loads(response.text)
        return WrittenTestGenerationOutput(**data)

    async def generate_tutor_lesson(
        self, content: str, title: str, language: str = "English"
    ) -> TutorLessonBase:
        prompt = PromptEngine.tutor_lesson_prompt(title=title, content=content, language=language)
        model = self._get_model(response_schema=TutorLessonBase)
        response = await model.generate_content_async(prompt)
        data = json.loads(response.text)
        return TutorLessonBase(**data)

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
        self, question: str, model_answer: str, student_answer: str
    ) -> WrittenEvaluationResponse:
        prompt = PromptEngine.written_eval_prompt(question, model_answer, student_answer)
        model = self._get_model(response_schema=WrittenEvaluationResponse)
        response = await model.generate_content_async(prompt)
        data = json.loads(response.text)
        return WrittenEvaluationResponse(**data)
