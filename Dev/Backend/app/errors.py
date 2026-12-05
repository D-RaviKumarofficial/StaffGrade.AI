"""Application exceptions mapped to the API error envelope."""

from logging import getLogger
from typing import Any

logger = getLogger(__name__)


class AppError(Exception):
    """Base error carrying an HTTP status and API error code.

    Use: Raised for expected failures mapped by the global handler.
    Input: status_code (int), code (str), message (str), details (list | None).
    Return: None (raised).
    """

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: list[dict[str, Any]] | None = None,
    ) -> None:
        """Store the failure metadata.

        Use: Builds an exception the HTTP layer can serialise.
        Input: status_code, code, message and optional details.
        Return: None.
        """

        try:
            super().__init__(message)
            self.status_code = status_code
            self.code = code
            self.message = message
            self.details = details
        except Exception as exc:
            logger.exception("Failed to initialise %s", type(self).__name__)
            raise RuntimeError("Failed to initialise application error") from exc


class BadRequestError(AppError):
    """Malformed request (HTTP 400).

    Use: Raised for semantically invalid input not caught by Pydantic.
    Input: message (str) and optional details.
    Return: None (raised).
    """

    def __init__(
        self,
        message: str,
        details: list[dict[str, Any]] | None = None,
    ) -> None:
        """Create a 400 validation error.

        Use: Reports invalid request fields or payloads.
        Input: message (str) and optional details.
        Return: None.
        """

        try:
            super().__init__(400, "VALIDATION_ERROR", message, details)
        except Exception as exc:
            logger.exception("Failed to initialise BadRequestError")
            raise RuntimeError("Failed to initialise BadRequestError") from exc


class UnauthorizedError(AppError):
    """Missing or invalid token (HTTP 401).

    Use: Raised by authentication dependencies.
    Input: message (str).
    Return: None (raised).
    """

    def __init__(self, message: str = "Authentication is required.") -> None:
        """Create a 401 error.

        Use: Rejects absent, expired or invalid access tokens.
        Input: message (str).
        Return: None.
        """

        try:
            super().__init__(401, "UNAUTHORIZED", message)
        except Exception as exc:
            logger.exception("Failed to initialise UnauthorizedError")
            raise RuntimeError("Failed to initialise UnauthorizedError") from exc


class InvalidCredentialsError(AppError):
    """Incorrect email/password combination (HTTP 401).

    Use: Raised by the login flow without revealing which field failed.
    Input: message (str).
    Return: None (raised).
    """

    def __init__(self, message: str = "Incorrect email or password.") -> None:
        """Create a 401 invalid-credentials error.

        Use: Reports failed authentication.
        Input: message (str).
        Return: None.
        """

        try:
            super().__init__(401, "INVALID_CREDENTIALS", message)
        except Exception as exc:
            logger.exception("Failed to initialise InvalidCredentialsError")
            raise RuntimeError("Failed to initialise InvalidCredentialsError") from exc


class RoleMismatchError(AppError):
    """Credentials valid but role differs (HTTP 401).

    Use: Raised when the selected login role does not match the account.
    Input: message (str).
    Return: None (raised).
    """

    def __init__(self, message: str) -> None:
        """Create a 401 role-mismatch error.

        Use: Tells the client to switch the selected role.
        Input: message (str).
        Return: None.
        """

        try:
            super().__init__(401, "ROLE_MISMATCH", message)
        except Exception as exc:
            logger.exception("Failed to initialise RoleMismatchError")
            raise RuntimeError("Failed to initialise RoleMismatchError") from exc


class ForbiddenError(AppError):
    """Authenticated but not allowed (HTTP 403).

    Use: Raised by role and ownership checks.
    Input: message (str).
    Return: None (raised).
    """

    def __init__(self, message: str = "You do not have access to this resource.") -> None:
        """Create a 403 error.

        Use: Blocks cross-role or cross-owner access.
        Input: message (str).
        Return: None.
        """

        try:
            super().__init__(403, "FORBIDDEN", message)
        except Exception as exc:
            logger.exception("Failed to initialise ForbiddenError")
            raise RuntimeError("Failed to initialise ForbiddenError") from exc


class AccountDisabledError(AppError):
    """Inactive account (HTTP 403).

    Use: Raised when an inactive user attempts to authenticate or continue.
    Input: message (str).
    Return: None (raised).
    """

    def __init__(self, message: str = "This account is inactive.") -> None:
        """Create a 403 account-disabled error.

        Use: Blocks disabled accounts.
        Input: message (str).
        Return: None.
        """

        try:
            super().__init__(403, "ACCOUNT_DISABLED", message)
        except Exception as exc:
            logger.exception("Failed to initialise AccountDisabledError")
            raise RuntimeError("Failed to initialise AccountDisabledError") from exc


class PayloadTooLargeError(AppError):
    """Upload exceeds the size limit (HTTP 413).

    Use: Raised for documents or answer sheets above 25 MB.
    Input: message (str).
    Return: None (raised).
    """

    def __init__(self, message: str) -> None:
        """Create a 413 error.

        Use: Rejects oversized uploads.
        Input: message (str).
        Return: None.
        """

        try:
            super().__init__(413, "PAYLOAD_TOO_LARGE", message)
        except Exception as exc:
            logger.exception("Failed to initialise PayloadTooLargeError")
            raise RuntimeError("Failed to initialise PayloadTooLargeError") from exc


class UnsupportedMediaTypeError(AppError):
    """Unsupported upload format (HTTP 415).

    Use: Raised when an upload is not a PDF.
    Input: message (str).
    Return: None (raised).
    """

    def __init__(self, message: str) -> None:
        """Create a 415 error.

        Use: Rejects non-PDF uploads.
        Input: message (str).
        Return: None.
        """

        try:
            super().__init__(415, "UNSUPPORTED_MEDIA_TYPE", message)
        except Exception as exc:
            logger.exception("Failed to initialise UnsupportedMediaTypeError")
            raise RuntimeError("Failed to initialise UnsupportedMediaTypeError") from exc


class BusinessRuleError(AppError):
    """Semantically valid but disallowed operation (HTTP 422).

    Use: Raised for publish/report preconditions.
    Input: message (str), code (str) and optional details.
    Return: None (raised).
    """

    def __init__(
        self,
        message: str,
        code: str = "BUSINESS_RULE_VIOLATION",
        details: list[dict[str, Any]] | None = None,
    ) -> None:
        """Create a 422 business-rule error.

        Use: Reports a violated domain rule.
        Input: message, optional code and details.
        Return: None.
        """

        try:
            super().__init__(422, code, message, details)
        except Exception as exc:
            logger.exception("Failed to initialise BusinessRuleError")
            raise RuntimeError("Failed to initialise BusinessRuleError") from exc


class NotFoundError(AppError):
    """Resource lookup failure (HTTP 404).

    Use: Raised when a requested identifier does not exist.
    Input: message (str).
    Return: None (raised).
    """

    def __init__(self, message: str) -> None:
        """Create a 404 error.

        Use: Signals an unknown examination, sheet or job.
        Input: message (str).
        Return: None.
        """

        try:
            super().__init__(404, "NOT_FOUND", message)
        except Exception as exc:
            logger.exception("Failed to initialise NotFoundError")
            raise RuntimeError("Failed to initialise NotFoundError") from exc


class ConflictError(AppError):
    """State conflict (HTTP 409).

    Use: Raised when no sheets are eligible for evaluation.
    Input: code (str), message (str).
    Return: None (raised).
    """

    def __init__(self, code: str, message: str) -> None:
        """Create a 409 error.

        Use: Reports a conflict the client must resolve by changing data.
        Input: code (str), message (str).
        Return: None.
        """

        try:
            super().__init__(409, code, message)
        except Exception as exc:
            logger.exception("Failed to initialise ConflictError")
            raise RuntimeError("Failed to initialise ConflictError") from exc


class UnprocessableError(AppError):
    """Business-rule violation (HTTP 422).

    Use: Raised for invalid transitions or an unready examination.
    Input: code (str), message (str), details (list | None).
    Return: None (raised).
    """

    def __init__(
        self,
        code: str,
        message: str,
        details: list[dict[str, Any]] | None = None,
    ) -> None:
        """Create a 422 error.

        Use: Reports a semantically invalid request.
        Input: code (str), message (str) and optional details.
        Return: None.
        """

        try:
            super().__init__(422, code, message, details)
        except Exception as exc:
            logger.exception("Failed to initialise UnprocessableError")
            raise RuntimeError("Failed to initialise UnprocessableError") from exc


class ServiceUnavailableError(AppError):
    """Downstream AI engine failure (HTTP 503).

    Use: Raised when AI evaluation cannot run temporarily.
    Input: message (str).
    Return: None (raised).
    """

    def __init__(self, message: str) -> None:
        """Create a 503 error.

        Use: Signals a temporary AI engine outage.
        Input: message (str).
        Return: None.
        """

        try:
            super().__init__(503, "AI_ENGINE_UNAVAILABLE", message)
        except Exception as exc:
            logger.exception("Failed to initialise ServiceUnavailableError")
            raise RuntimeError("Failed to initialise ServiceUnavailableError") from exc


class InternalError(AppError):
    """Unexpected server failure (HTTP 500).

    Use: Wraps unexpected exceptions so clients get the standard envelope.
    Input: message (str), optional details.
    Return: None (raised).
    """

    def __init__(
        self,
        message: str = "An unexpected server error occurred.",
        details: list[dict[str, Any]] | None = None,
    ) -> None:
        """Create a 500 error.

        Use: Maps unhandled exceptions to ``INTERNAL_ERROR``.
        Input: message (str) and optional details.
        Return: None.
        """

        try:
            super().__init__(500, "INTERNAL_ERROR", message, details)
        except Exception as exc:
            logger.exception("Failed to initialise InternalError")
            raise RuntimeError("Failed to initialise InternalError") from exc
