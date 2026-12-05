"""User and refresh-session repositories."""

from dataclasses import dataclass
from datetime import datetime
from logging import getLogger
from threading import RLock
from typing import Protocol

from app.models.entities import UserRecord

logger = getLogger(__name__)


@dataclass(frozen=True)
class RefreshSession:
    """Stored refresh token session.

    Use: Tracks issued refresh tokens for rotation and revocation.
    Input: token id, user id, expiry and revoked flag.
    Return: Immutable session record.
    """

    jti: str
    user_id: str
    expires_at: datetime
    revoked: bool = False


class UserRepository(Protocol):
    """Read/write contract for user accounts.

    Use: Backs login, token validation and account creation.
    Input: User ids, emails or records.
    Return: UserRecord instances or None.
    """

    def get(self, user_id: str) -> UserRecord | None:
        """Fetch a user by id.

        Use: Resolves the subject in an access token.
        Input: user_id (str).
        Return: UserRecord or None.
        """

    def get_by_email(self, email: str) -> UserRecord | None:
        """Fetch a user by email.

        Use: Authenticates login requests.
        Input: email (str).
        Return: UserRecord or None.
        """

    def save(self, user: UserRecord) -> UserRecord:
        """Insert or replace a user.

        Use: Persists newly created staff/student accounts.
        Input: user (UserRecord).
        Return: The stored record.
        """

    def list_all(self) -> list[UserRecord]:
        """List all users.

        Use: Diagnostics and seeded account checks.
        Input: None.
        Return: list[UserRecord].
        """


class InMemoryUserRepository:
    """Thread-safe in-memory user repository.

    Use: Holds seeded accounts for the POC.
    Input: Initial users.
    Return: Repository instance.
    """

    def __init__(self, users: list[UserRecord]) -> None:
        """Build the repository from seed users.

        Use: Indexes users by id and case-insensitive email.
        Input: users (list[UserRecord]).
        Return: None.
        """

        try:
            self._items: dict[str, UserRecord] = {user.id: user for user in users}
            self._lock = RLock()
        except Exception as exc:
            logger.exception("Failed to initialise user repository")
            raise RuntimeError("Failed to initialise user repository") from exc

    def get(self, user_id: str) -> UserRecord | None:
        """Fetch a user by id.

        Use: Resolves token subjects.
        Input: user_id (str).
        Return: UserRecord or None.
        """

        try:
            with self._lock:
                return self._items.get(user_id)
        except Exception as exc:
            logger.exception("Failed to fetch user %s", user_id)
            raise RuntimeError(f"Failed to fetch user {user_id}") from exc

    def get_by_email(self, email: str) -> UserRecord | None:
        """Fetch a user by email.

        Use: Authenticates login requests.
        Input: email (str).
        Return: UserRecord or None.
        """

        try:
            normalised = email.strip().casefold()
            with self._lock:
                return next(
                    (
                        user
                        for user in self._items.values()
                        if user.email.casefold() == normalised
                    ),
                    None,
                )
        except Exception as exc:
            logger.exception("Failed to fetch user by email")
            raise RuntimeError("Failed to fetch user by email") from exc

    def save(self, user: UserRecord) -> UserRecord:
        """Insert or replace a user.

        Use: Persists new accounts.
        Input: user (UserRecord).
        Return: The stored record.
        """

        try:
            with self._lock:
                self._items[user.id] = user
                return user
        except Exception as exc:
            logger.exception("Failed to store user %s", user.id)
            raise RuntimeError(f"Failed to store user {user.id}") from exc

    def list_all(self) -> list[UserRecord]:
        """List all users.

        Use: Diagnostics and seed checks.
        Input: None.
        Return: list[UserRecord].
        """

        try:
            with self._lock:
                return list(self._items.values())
        except Exception as exc:
            logger.exception("Failed to list users")
            raise RuntimeError("Failed to list users") from exc


class RefreshTokenRepository(Protocol):
    """Read/write contract for refresh sessions.

    Use: Enables refresh-token rotation and logout revocation.
    Input: Session ids or user ids.
    Return: RefreshSession instances or None.
    """

    def save(self, session: RefreshSession) -> RefreshSession:
        """Insert or replace a refresh session.

        Use: Records a newly issued refresh token.
        Input: session (RefreshSession).
        Return: The stored session.
        """

    def get(self, jti: str) -> RefreshSession | None:
        """Fetch a session by token id.

        Use: Validates refresh tokens.
        Input: jti (str).
        Return: RefreshSession or None.
        """

    def revoke(self, jti: str) -> None:
        """Revoke one refresh session.

        Use: Rotates refresh tokens on refresh.
        Input: jti (str).
        Return: None.
        """

    def revoke_all_for_user(self, user_id: str) -> None:
        """Revoke all sessions for a user.

        Use: Signs the user out.
        Input: user_id (str).
        Return: None.
        """


class InMemoryRefreshTokenRepository:
    """Thread-safe in-memory refresh-session repository.

    Use: Holds refresh sessions for the process lifetime.
    Input: No initial data.
    Return: Repository instance.
    """

    def __init__(self) -> None:
        """Create an empty refresh-session store.

        Use: Initialises the index and lock.
        Input: None.
        Return: None.
        """

        try:
            self._items: dict[str, RefreshSession] = {}
            self._lock = RLock()
        except Exception as exc:
            logger.exception("Failed to initialise refresh repository")
            raise RuntimeError("Failed to initialise refresh repository") from exc

    def save(self, session: RefreshSession) -> RefreshSession:
        """Insert or replace a refresh session.

        Use: Records login/refresh sessions.
        Input: session (RefreshSession).
        Return: The stored session.
        """

        try:
            with self._lock:
                self._items[session.jti] = session
                return session
        except Exception as exc:
            logger.exception("Failed to store refresh session")
            raise RuntimeError("Failed to store refresh session") from exc

    def get(self, jti: str) -> RefreshSession | None:
        """Fetch a session by token id.

        Use: Validates refresh tokens.
        Input: jti (str).
        Return: RefreshSession or None.
        """

        try:
            with self._lock:
                return self._items.get(jti)
        except Exception as exc:
            logger.exception("Failed to fetch refresh session")
            raise RuntimeError("Failed to fetch refresh session") from exc

    def revoke(self, jti: str) -> None:
        """Revoke one refresh session.

        Use: Prevents refresh-token replay.
        Input: jti (str).
        Return: None.
        """

        try:
            with self._lock:
                session = self._items.get(jti)
                if session is not None:
                    self._items[jti] = RefreshSession(
                        jti=session.jti,
                        user_id=session.user_id,
                        expires_at=session.expires_at,
                        revoked=True,
                    )
        except Exception as exc:
            logger.exception("Failed to revoke refresh session")
            raise RuntimeError("Failed to revoke refresh session") from exc

    def revoke_all_for_user(self, user_id: str) -> None:
        """Revoke all sessions for a user.

        Use: Signs the user out.
        Input: user_id (str).
        Return: None.
        """

        try:
            with self._lock:
                for jti, session in list(self._items.items()):
                    if session.user_id == user_id:
                        self._items[jti] = RefreshSession(
                            jti=session.jti,
                            user_id=session.user_id,
                            expires_at=session.expires_at,
                            revoked=True,
                        )
        except Exception as exc:
            logger.exception("Failed to revoke refresh sessions for %s", user_id)
            raise RuntimeError("Failed to revoke refresh sessions") from exc
