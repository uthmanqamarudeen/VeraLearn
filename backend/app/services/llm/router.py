"""
LLM Provider Router & Factory
Instantiates and routes generation requests to the active or requested AI model.
"""

import os
from typing import Literal
from .base import BaseLLMProvider
from .gemini_provider import GeminiProvider
from .openai_compatible_provider import OpenAICompatibleProvider

ProviderType = Literal["gemini", "deepseek", "openai", "groq"]


class LLMRouter:
    @staticmethod
    def get_provider(provider_type: ProviderType | None = None) -> BaseLLMProvider:
        if provider_type is None:
            provider_type = os.getenv("ACTIVE_LLM_PROVIDER", "gemini").lower()  # type: ignore

        if provider_type == "gemini":
            api_key = os.getenv("GEMINI_API_KEY", "")
            model = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
            return GeminiProvider(api_key=api_key, model_name=model)

        elif provider_type == "deepseek":
            api_key = os.getenv("DEEPSEEK_API_KEY", "")
            model = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")
            return OpenAICompatibleProvider(
                api_key=api_key,
                model_name=model,
                base_url="https://api.deepseek.com",
            )

        elif provider_type == "groq":
            api_key = os.getenv("GROQ_API_KEY", "")
            model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
            return OpenAICompatibleProvider(
                api_key=api_key,
                model_name=model,
                base_url="https://api.groq.com/openai/v1",
            )

        elif provider_type == "openai":
            api_key = os.getenv("OPENAI_API_KEY", "")
            model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
            return OpenAICompatibleProvider(api_key=api_key, model_name=model)

        else:
            raise ValueError(f"Unsupported LLM provider type: {provider_type}")
