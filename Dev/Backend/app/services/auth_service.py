"""Authentication service: login, refresh and logout."""

from collections.abc import Callable
from datetime import datetime, timezone
from logging import getLogger

from app.errors import (
    AccountDisabledError,
    AppError,
    InternalError,
    InvalidCredentialsError,
    RoleMismatchError,
    UnauthorizedError,
)
from app.models.entities import LoginRequest, LoginResponse, TokenPair, UserRecord
from app.models.enums import AccountStatus
from app.repositories import RefreshSession, RefreshTokenRepository, UserRepository
from app.security import (
    ACCESS_TOKEN_TTL_SECONDS,
    REFRESH_TOKEN_TTL_SECONDS,
    create_token,
    decode_token,
    verify_password,
)

logger = getLogger(__name__)

Clock = Callable[[], datetime]


class AuthService:
    """Coordinate credential checks and token lifecycle.

    Use: Backs the auth endpoints and token validation helpers.
    Input: User/refresh repositories and an optional clock.
    Return: Service instance.
    """

    def __init__(
        self,
        users: UserRepository,
        refresh_tokens: RefreshTokenRepository,
        clock: Clock | None = None,
    ) -> None:
        """Wire the service to its repositories.

        Use: Enables dependency injection and deterministic tests.
        Input: repositories and optional UTC clock.
        Return: None.
        """

        try:
            self._users = users
            self._refresh_tokens = refresh_tokens
            self._clock = clock or (lambda: datetime.now(timezone.utc))
        except Exception as exc:
            logger.exception("Failed to initialise auth service")
            raise RuntimeError("Failed to initialise auth service") from exc

    def login(self, request: LoginRequest) -> LoginResponse:
        """Authenticate credentials and issue tokens.

        Use: Backs ``POST /auth/login``.
        Input: LoginRequest.
        Return: LoginResponse.
        """

        try:
            user = self._users.get_by_email(request.email)
            if user is None or not verify_password(request.password, user.password_hash):
                raise InvalidCredentialsError()
            if user.role != request.role:
                raise RoleMismatchError(
                    f"This account is registered as {user.role}. "
                    "Switch the role and retry."
                )
            if user.status is not AccountStatus.ACTIVE:
                raise AccountDisabledError()
            tokens = self._issue_pair(user)
            return LoginResponse(**tokens.model_dump(), user=self._public_user(user))
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Login failed")
            raise InternalError("Login failed.") from exc

    def refresh(self, refresh_token: str) -> TokenPair:
        """Exchange a refresh token for a new token pair.

        Use: Backs ``POST /auth/refresh`` with rotation.
        Input: refresh token (str).
        Return: TokenPair.
        """

        try:
            claims = decode_token(refresh_token, "refresh")
            jti = str(claims.get("jti", ""))
            session = self._refresh_tokens.get(jti)
            if (
                session is None
                or session.revoked
                or session.expires_at <= self._now()
            ):
                raise UnauthorizedError("The refresh token is invalid or has expired.")

            user = self._users.get(session.user_id)
            if user is None:
                raise UnauthorizedError("The refresh token user no longer exists.")
            if user.status is not AccountStatus.ACTIVE:
                raise AccountDisabledError()

            self._refresh_tokens.revoke(jti)
            return self._issue_pair(user)
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Token refresh failed")
            raise InternalError("Token refresh failed.") from exc

    def logout(self, user_id: str) -> None:
        """Revoke every refresh session for a user.

        Use: Backs ``POST /auth/logout``.
        Input: user_id (str).
        Return: None.
        """

        try:
            self._refresh_tokens.revoke_all_for_user(user_id)
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Logout failed for %s", user_id)
            raise InternalError("Logout failed.") from exc

    def get_user(self, user_id: str) -> UserRecord:
        """Load a user or raise 401.

        Use: Resolves access-token subjects.
        Input: user_id (str).
        Return: UserRecord.
        """

        try:
            user = self._users.get(user_id)
            if user is None:
                raise UnauthorizedError("The access token is no longer valid.")
            if user.status is not AccountStatus.ACTIVE:
                raise AccountDisabledError()
            return user
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to load authenticated user")
            raise InternalError("Failed to load authenticated user.") from exc

    def _issue_pair(self, user: UserRecord) -> TokenPair:
        """Create and persist a new access/refresh pair.

        Use: Shared by login and refresh.
        Input: UserRecord.
        Return: TokenPair.
        """

        try:
            access_token, _, _ = create_token(
                user.id, user.role, "access", ACCESS_TOKEN_TTL_SECONDS
            )
            refresh_token, refresh_jti, refresh_expires = create_token(
                user.id, user.role, "refresh", REFRESH_TOKEN_TTL_SECONDS
            )
            self._refresh_tokens.save(
                RefreshSession(
                    jti=refresh_jti,
                    user_id=user.id,
                    expires_at=refresh_expires,
                )
            )
            return TokenPair(
                access_token=access_token,
                refresh_token=refresh_token,
                expires_in=ACCESS_TOKEN_TTL_SECONDS,
            )
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to issue token pair")
            raise InternalError("Failed to issue token pair.") from exc

    def _public_user(self, user: UserRecord):
        """Project a user record onto the public user model.

        Use: Keeps password hashes and status out of responses.
        Input: UserRecord.
        Return: User.
        """

        try:
            from app.models.entities import User

            return User.model_validate(user)
        except Exception as exc:
            logger.exception("Failed to project user")
            raise InternalError("Failed to project user.") from exc

    def _now(self) -> datetime:
        """Return the current UTC timestamp.

        Use: Centralises time access for refresh checks.
        Input: None.
        Return: timezone-aware datetime.
        """

        try:
            return self._clock()
        except Exception as exc:
            logger.exception("Failed to read auth clock")
            raise InternalError("Failed to read auth clock.") from exc
