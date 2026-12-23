"""Emo-AI Neural Observatory wrapper package (read-only adapter around emo_ai)."""

from .engine_adapter import EmoEngineAdapter, EngineAdapterError

__all__ = ["EmoEngineAdapter", "EngineAdapterError"]
