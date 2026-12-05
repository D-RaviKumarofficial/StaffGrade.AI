"""Composition root: builds repositories and injects the AI service."""

from functools import lru_cache
from logging import getLogger

from app.errors import InternalError
from app.repositories import (
    InMemoryAnswerSheetRepository,
    InMemoryEvaluationJobRepository,
    InMemoryExaminationRepository,
)
from app.repositories.seed import build_answer_sheets, build_examinations
from app.services import AIEvaluationService

logger = getLogger(__name__)


@lru_cache(maxsize=1)
def get_ai_service() -> AIEvaluationService:
    """Create (once) and return the configured AI service.

    Use: FastAPI dependency wiring in-memory repositories with seed data.
    Input: None.
    Return: AIEvaluationService singleton.
    """

    try:
        examinations = build_examinations()
        answer_sheets = build_answer_sheets(examinations)
        return AIEvaluationService(
            examinations=InMemoryExaminationRepository(examinations),
            answer_sheets=InMemoryAnswerSheetRepository(answer_sheets),
            jobs=InMemoryEvaluationJobRepository(),
        )
    except Exception as exc:
        logger.exception("Failed to build the AI evaluation service")
        raise InternalError("Failed to initialise the AI evaluation service.") from exc
