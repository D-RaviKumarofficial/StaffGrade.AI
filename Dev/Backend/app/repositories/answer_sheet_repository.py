"""Answer-sheet repository contract and in-memory implementation."""

from logging import getLogger
from threading import RLock
from typing import Protocol

from app.models.entities import AnswerSheetRecord
from app.models.enums import PaperStatus

logger = getLogger(__name__)


class AnswerSheetRepository(Protocol):
    """Read/write contract for answer-sheet records.

    Use: Gives the service storage-agnostic sheet access.
    Input: Sheet ids, exam ids or complete records.
    Return: Records or None.
    """

    def get(self, sheet_id: str) -> AnswerSheetRecord | None:
        """Fetch one sheet.

        Use: Single-PDF evaluation and polling.
        Input: sheet_id (str).
        Return: AnswerSheetRecord or None.
        """

    def list_by_exam(self, exam_id: str) -> list[AnswerSheetRecord]:
        """List sheets for an examination.

        Use: Batch evaluation eligibility scan.
        Input: exam_id (str).
        Return: list[AnswerSheetRecord].
        """

    def list_by_status(self, status: PaperStatus) -> list[AnswerSheetRecord]:
        """List sheets by status.

        Use: Staff review queue and diagnostics.
        Input: status (PaperStatus).
        Return: list[AnswerSheetRecord].
        """

    def upsert(self, sheet: AnswerSheetRecord) -> AnswerSheetRecord:
        """Insert or replace a sheet.

        Use: Persist status transitions and AI results.
        Input: sheet (AnswerSheetRecord).
        Return: The stored record.
        """

    def list_all(self) -> list[AnswerSheetRecord]:
        """List all sheets.

        Use: Diagnostics and future listing endpoints.
        Input: None.
        Return: list[AnswerSheetRecord].
        """

    def list_by_student(self, student_id: str) -> list[AnswerSheetRecord]:
        """List sheets for a student.

        Use: Student results and detail pages.
        Input: student_id (str).
        Return: list[AnswerSheetRecord].
        """

    def delete(self, sheet_id: str) -> None:
        """Delete one sheet.

        Use: Cascade deletion for exams and students.
        Input: sheet_id (str).
        Return: None.
        """


class InMemoryAnswerSheetRepository:
    """Thread-safe in-memory answer-sheet repository.

    Use: Holds seed sheets for the POC; restart resets state.
    Input: Initial records.
    Return: Repository instance.
    """

    def __init__(self, sheets: list[AnswerSheetRecord]) -> None:
        """Build the repository from seed sheets.

        Use: Indexes records by id.
        Input: sheets (list[AnswerSheetRecord]).
        Return: None.
        """

        try:
            self._items: dict[str, AnswerSheetRecord] = {
                sheet.id: sheet for sheet in sheets
            }
            self._lock = RLock()
        except Exception as exc:
            logger.exception("Failed to initialise answer-sheet repository")
            raise RuntimeError("Failed to initialise answer-sheet repository") from exc

    def get(self, sheet_id: str) -> AnswerSheetRecord | None:
        """Fetch one sheet.

        Use: Single-PDF evaluation and polling.
        Input: sheet_id (str).
        Return: AnswerSheetRecord or None.
        """

        try:
            with self._lock:
                return self._items.get(sheet_id)
        except Exception as exc:
            logger.exception("Failed to fetch answer sheet %s", sheet_id)
            raise RuntimeError(f"Failed to fetch answer sheet {sheet_id}") from exc

    def list_by_exam(self, exam_id: str) -> list[AnswerSheetRecord]:
        """List sheets for an examination.

        Use: Batch evaluation eligibility scan.
        Input: exam_id (str).
        Return: list[AnswerSheetRecord].
        """

        try:
            with self._lock:
                return [
                    sheet for sheet in self._items.values() if sheet.exam_id == exam_id
                ]
        except Exception as exc:
            logger.exception("Failed to list answer sheets for %s", exam_id)
            raise RuntimeError(f"Failed to list answer sheets for {exam_id}") from exc

    def list_by_status(self, status: PaperStatus) -> list[AnswerSheetRecord]:
        """List sheets by status.

        Use: Staff review queue and diagnostics.
        Input: status (PaperStatus).
        Return: list[AnswerSheetRecord].
        """

        try:
            with self._lock:
                return [
                    sheet for sheet in self._items.values() if sheet.status is status
                ]
        except Exception as exc:
            logger.exception("Failed to list answer sheets with status %s", status)
            raise RuntimeError(
                f"Failed to list answer sheets with status {status}"
            ) from exc

    def upsert(self, sheet: AnswerSheetRecord) -> AnswerSheetRecord:
        """Insert or replace a sheet.

        Use: Persist status transitions and AI results.
        Input: sheet (AnswerSheetRecord).
        Return: The stored record.
        """

        try:
            with self._lock:
                self._items[sheet.id] = sheet
                return sheet
        except Exception as exc:
            logger.exception("Failed to store answer sheet %s", sheet.id)
            raise RuntimeError(f"Failed to store answer sheet {sheet.id}") from exc

    def list_all(self) -> list[AnswerSheetRecord]:
        """List all sheets.

        Use: Diagnostics and future listing endpoints.
        Input: None.
        Return: list[AnswerSheetRecord].
        """

        try:
            with self._lock:
                return list(self._items.values())
        except Exception as exc:
            logger.exception("Failed to list answer sheets")
            raise RuntimeError("Failed to list answer sheets") from exc

    def list_by_student(self, student_id: str) -> list[AnswerSheetRecord]:
        """List sheets for a student.

        Use: Student results and detail pages.
        Input: student_id (str).
        Return: list[AnswerSheetRecord].
        """

        try:
            with self._lock:
                return [
                    sheet
                    for sheet in self._items.values()
                    if sheet.student_id == student_id
                ]
        except Exception as exc:
            logger.exception("Failed to list answer sheets for %s", student_id)
            raise RuntimeError(
                f"Failed to list answer sheets for {student_id}"
            ) from exc

    def delete(self, sheet_id: str) -> None:
        """Delete one sheet.

        Use: Cascade deletion for exams and students.
        Input: sheet_id (str).
        Return: None.
        """

        try:
            with self._lock:
                self._items.pop(sheet_id, None)
        except Exception as exc:
            logger.exception("Failed to delete answer sheet %s", sheet_id)
            raise RuntimeError(f"Failed to delete answer sheet {sheet_id}") from exc
