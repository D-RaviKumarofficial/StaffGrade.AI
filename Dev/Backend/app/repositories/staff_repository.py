"""Staff-member repository contract and in-memory implementation."""

from logging import getLogger
from threading import RLock
from typing import Protocol

from app.models.entities import StaffMember

logger = getLogger(__name__)


class StaffRepository(Protocol):
    """Read/write contract for staff records.

    Use: Decouples staff services from storage.
    Input: Staff ids or records.
    Return: StaffMember instances or None.
    """

    def get(self, staff_id: str) -> StaffMember | None:
        """Fetch one staff member.

        Use: Profiles, assignments and ownership checks.
        Input: staff_id (str).
        Return: StaffMember or None.
        """

    def list_all(self) -> list[StaffMember]:
        """List all staff members.

        Use: Directory and dashboard queries.
        Input: None.
        Return: list[StaffMember].
        """

    def save(self, staff: StaffMember) -> StaffMember:
        """Insert or replace a staff member.

        Use: Creates and updates staff records.
        Input: staff (StaffMember).
        Return: The stored record.
        """

    def delete(self, staff_id: str) -> None:
        """Delete a staff member.

        Use: Admin staff deletion.
        Input: staff_id (str).
        Return: None.
        """


class InMemoryStaffRepository:
    """Thread-safe in-memory staff repository.

    Use: Holds seeded and newly created staff for the POC.
    Input: Initial staff.
    Return: Repository instance.
    """

    def __init__(self, staff: list[StaffMember]) -> None:
        """Build the repository from seed staff.

        Use: Indexes staff by id.
        Input: staff (list[StaffMember]).
        Return: None.
        """

        try:
            self._items: dict[str, StaffMember] = {member.id: member for member in staff}
            self._lock = RLock()
        except Exception as exc:
            logger.exception("Failed to initialise staff repository")
            raise RuntimeError("Failed to initialise staff repository") from exc

    def get(self, staff_id: str) -> StaffMember | None:
        """Fetch one staff member.

        Use: Profiles, assignments and ownership checks.
        Input: staff_id (str).
        Return: StaffMember or None.
        """

        try:
            with self._lock:
                return self._items.get(staff_id)
        except Exception as exc:
            logger.exception("Failed to fetch staff member %s", staff_id)
            raise RuntimeError(f"Failed to fetch staff member {staff_id}") from exc

    def list_all(self) -> list[StaffMember]:
        """List all staff members.

        Use: Directory and dashboard queries.
        Input: None.
        Return: list[StaffMember].
        """

        try:
            with self._lock:
                return list(self._items.values())
        except Exception as exc:
            logger.exception("Failed to list staff members")
            raise RuntimeError("Failed to list staff members") from exc

    def save(self, staff: StaffMember) -> StaffMember:
        """Insert or replace a staff member.

        Use: Creates and updates staff records.
        Input: staff (StaffMember).
        Return: The stored record.
        """

        try:
            with self._lock:
                self._items[staff.id] = staff
                return staff
        except Exception as exc:
            logger.exception("Failed to store staff member %s", staff.id)
            raise RuntimeError(f"Failed to store staff member {staff.id}") from exc

    def delete(self, staff_id: str) -> None:
        """Delete a staff member.

        Use: Admin staff deletion.
        Input: staff_id (str).
        Return: None.
        """

        try:
            with self._lock:
                self._items.pop(staff_id, None)
        except Exception as exc:
            logger.exception("Failed to delete staff member %s", staff_id)
            raise RuntimeError(f"Failed to delete staff member {staff_id}") from exc
