"""Examination repository contract and in-memory implementation."""

from logging import getLogger
from threading import RLock
from typing import Protocol

from app.models.entities import Examination

logger = getLogger(__name__)


class ExaminationRepository(Protocol):
    """Read contract for examination aggregates.

    Use: Decouples the service from storage.
    Input: Examination identifiers.
    Return: Examination aggregates or None.
    """

    def get(self, exam_id: str) -> Examination | None:
        """Fetch one examination.

        Use: AI service needs its answer key and roster.
        Input: exam_id (str).
        Return: Examination or None.
        """

    def list_all(self) -> list[Examination]:
        """List all examinations.

        Use: Diagnostics and future listing endpoints.
        Input: None.
        Return: list[Examination].
        """

    def save(self, exam: Examination) -> Examination:
        """Insert or replace an examination.

        Use: Create, update and document-upload flows.
        Input: exam (Examination).
        Return: The stored examination.
        """

    def delete(self, exam_id: str) -> None:
        """Delete an examination.

        Use: Admin/staff examination deletion.
        Input: exam_id (str).
        Return: None.
        """


class InMemoryExaminationRepository:
    """Thread-safe in-memory examination repository.

    Use: Provides seed data for the POC.
    Input: Initial examinations.
    Return: Repository instance.
    """

    def __init__(self, examinations: list[Examination]) -> None:
        """Build the repository from seed examinations.

        Use: Indexes examinations by id.
        Input: examinations (list[Examination]).
        Return: None.
        """

        try:
            self._items: dict[str, Examination] = {
                exam.id: exam for exam in examinations
            }
            self._lock = RLock()
        except Exception as exc:
            logger.exception("Failed to initialise examination repository")
            raise RuntimeError("Failed to initialise examination repository") from exc

    def get(self, exam_id: str) -> Examination | None:
        """Fetch one examination.

        Use: Called before PII validation and scoring.
        Input: exam_id (str).
        Return: Examination or None.
        """

        try:
            with self._lock:
                return self._items.get(exam_id)
        except Exception as exc:
            logger.exception("Failed to fetch examination %s", exam_id)
            raise RuntimeError(f"Failed to fetch examination {exam_id}") from exc

    def list_all(self) -> list[Examination]:
        """List all examinations.

        Use: Diagnostics and future listing endpoints.
        Input: None.
        Return: list[Examination].
        """

        try:
            with self._lock:
                return list(self._items.values())
        except Exception as exc:
            logger.exception("Failed to list examinations")
            raise RuntimeError("Failed to list examinations") from exc

    def save(self, exam: Examination) -> Examination:
        """Insert or replace an examination.

        Use: Create, update and document-upload flows.
        Input: exam (Examination).
        Return: The stored examination.
        """

        try:
            with self._lock:
                self._items[exam.id] = exam
                return exam
        except Exception as exc:
            logger.exception("Failed to store examination %s", exam.id)
            raise RuntimeError(f"Failed to store examination {exam.id}") from exc

    def delete(self, exam_id: str) -> None:
        """Delete an examination.

        Use: Admin/staff examination deletion.
        Input: exam_id (str).
        Return: None.
        """

        try:
            with self._lock:
                self._items.pop(exam_id, None)
        except Exception as exc:
            logger.exception("Failed to delete examination %s", exam_id)
            raise RuntimeError(f"Failed to delete examination {exam_id}") from exc
