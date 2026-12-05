"""Student repository contract and in-memory implementation."""

from logging import getLogger
from threading import RLock
from typing import Protocol

from app.models.entities import Student

logger = getLogger(__name__)


class StudentRepository(Protocol):
    """Read/write contract for student records.

    Use: Decouples student services from storage.
    Input: Student ids or records.
    Return: Student instances or None.
    """

    def get(self, student_id: str) -> Student | None:
        """Fetch one student.

        Use: Profiles, assignments and roster lookups.
        Input: student_id (str).
        Return: Student or None.
        """

    def list_all(self) -> list[Student]:
        """List all students.

        Use: Directory, dashboard and roster queries.
        Input: None.
        Return: list[Student].
        """

    def save(self, student: Student) -> Student:
        """Insert or replace a student.

        Use: Creates and updates student records.
        Input: student (Student).
        Return: The stored record.
        """

    def delete(self, student_id: str) -> None:
        """Delete a student.

        Use: Admin student deletion.
        Input: student_id (str).
        Return: None.
        """


class InMemoryStudentRepository:
    """Thread-safe in-memory student repository.

    Use: Holds seeded and newly created students for the POC.
    Input: Initial students.
    Return: Repository instance.
    """

    def __init__(self, students: list[Student]) -> None:
        """Build the repository from seed students.

        Use: Indexes students by id.
        Input: students (list[Student]).
        Return: None.
        """

        try:
            self._items: dict[str, Student] = {student.id: student for student in students}
            self._lock = RLock()
        except Exception as exc:
            logger.exception("Failed to initialise student repository")
            raise RuntimeError("Failed to initialise student repository") from exc

    def get(self, student_id: str) -> Student | None:
        """Fetch one student.

        Use: Profiles, assignments and roster lookups.
        Input: student_id (str).
        Return: Student or None.
        """

        try:
            with self._lock:
                return self._items.get(student_id)
        except Exception as exc:
            logger.exception("Failed to fetch student %s", student_id)
            raise RuntimeError(f"Failed to fetch student {student_id}") from exc

    def list_all(self) -> list[Student]:
        """List all students.

        Use: Directory, dashboard and roster queries.
        Input: None.
        Return: list[Student].
        """

        try:
            with self._lock:
                return list(self._items.values())
        except Exception as exc:
            logger.exception("Failed to list students")
            raise RuntimeError("Failed to list students") from exc

    def save(self, student: Student) -> Student:
        """Insert or replace a student.

        Use: Creates and updates student records.
        Input: student (Student).
        Return: The stored record.
        """

        try:
            with self._lock:
                self._items[student.id] = student
                return student
        except Exception as exc:
            logger.exception("Failed to store student %s", student.id)
            raise RuntimeError(f"Failed to store student {student.id}") from exc

    def delete(self, student_id: str) -> None:
        """Delete a student.

        Use: Admin student deletion.
        Input: student_id (str).
        Return: None.
        """

        try:
            with self._lock:
                self._items.pop(student_id, None)
        except Exception as exc:
            logger.exception("Failed to delete student %s", student_id)
            raise RuntimeError(f"Failed to delete student {student_id}") from exc
