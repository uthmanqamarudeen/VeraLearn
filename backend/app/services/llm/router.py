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

_PLACEHOLDER_MARKERS = ("your_", "_here", "placeholder")


def _require_api_key(env_var: str) -> str:
    value = os.getenv(env_var, "").strip()
    if not value or any(marker in value.lower() for marker in _PLACEHOLDER_MARKERS):
        raise ValueError(f"LLM provider credential '{env_var}' is not configured.")
    return value


class LLMRouter:
    @staticmethod
    def get_provider(provider_type: ProviderType | None = None) -> BaseLLMProvider:
        if provider_type is None:
            provider_type = os.getenv("ACTIVE_LLM_PROVIDER", "gemini").strip().lower()  # type: ignore

        if provider_type == "gemini":
            api_key = _require_api_key("GEMINI_API_KEY")
            model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
            return GeminiProvider(api_key=api_key, model_name=model)

        if provider_type == "deepseek":
            api_key = _require_api_key("DEEPSEEK_API_KEY")
            model = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")
            return OpenAICompatibleProvider(
                api_key=api_key,
                model_name=model,
                base_url="https://api.deepseek.com",
            )

        if provider_type == "groq":
            api_key = _require_api_key("GROQ_API_KEY")
            model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
            return OpenAICompatibleProvider(
                api_key=api_key,
                model_name=model,
                base_url="https://api.groq.com/openai/v1",
            )

        if provider_type == "openai":
            api_key = _require_api_key("OPENAI_API_KEY")
            model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
            return OpenAICompatibleProvider(api_key=api_key, model_name=model)

        raise ValueError(f"Unsupported LLM provider type: {provider_type}")
