"""Password hashing and JWT helpers for authentication."""

import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from logging import getLogger
from typing import Any, Literal
from uuid import uuid4

import jwt

from app.errors import UnauthorizedError

logger = getLogger(__name__)

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "StaffGrade.Ai")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_TTL_SECONDS = int(os.getenv("JWT_ACCESS_TTL_SECONDS", "3600"))
REFRESH_TOKEN_TTL_SECONDS = int(os.getenv("JWT_REFRESH_TTL_SECONDS", "5400"))
PASSWORD_ITERATIONS = 120_000

TokenType = Literal["access", "refresh"]


def hash_password(password: str) -> str:
    """Hash a password with PBKDF2-SHA256.

    Use: Stores seed and newly created account passwords safely.
    Input: password (str).
    Return: ``salt$hash`` string.
    """

    try:
        salt = secrets.token_hex(16)
        digest = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt.encode("utf-8"), PASSWORD_ITERATIONS
        )
        return f"{salt}${digest.hex()}"
    except Exception as exc:
        logger.exception("Failed to hash password")
        raise RuntimeError("Failed to hash password") from exc


def verify_password(password: str, stored_hash: str) -> bool:
    """Compare a plaintext password with a stored PBKDF2 hash.

    Use: Authenticates login requests.
    Input: password (str) and stored_hash (str).
    Return: True when the password matches.
    """

    try:
        salt, expected = stored_hash.split("$", 1)
        digest = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt.encode("utf-8"), PASSWORD_ITERATIONS
        )
        return hmac.compare_digest(digest.hex(), expected)
    except Exception:
        logger.warning("Password verification failed", exc_info=True)
        return False


def create_token(
    user_id: str,
    role: str,
    token_type: TokenType,
    ttl_seconds: int,
) -> tuple[str, str, datetime]:
    """Issue a signed JWT with an expiry and unique id.

    Use: Creates access and refresh tokens at login and refresh.
    Input: user id, role, token type and lifetime.
    Return: (token, jti, expires_at).
    """

    try:
        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(seconds=ttl_seconds)
        jti = uuid4().hex
        payload: dict[str, Any] = {
            "sub": user_id,
            "role": role,
            "type": token_type,
            "iat": int(now.timestamp()),
            "exp": int(expires_at.timestamp()),
            "jti": jti,
        }
        token = jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
        return token, jti, expires_at
    except Exception as exc:
        logger.exception("Failed to create %s token", token_type)
        raise RuntimeError("Failed to create token") from exc


def decode_token(token: str, expected_type: TokenType) -> dict[str, Any]:
    """Verify and decode a JWT.

    Use: Validates access and refresh tokens before use.
    Input: token (str) and expected token type.
    Return: Decoded claims.
    """

    try:
        claims = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM],
            options={"require": ["exp", "sub", "type"]},
        )
        if claims.get("type") != expected_type:
            raise UnauthorizedError("The supplied token has the wrong type.")
        return claims
    except UnauthorizedError:
        raise
    except jwt.ExpiredSignatureError as exc:
        logger.info("Rejected expired %s token", expected_type)
        raise UnauthorizedError("The token has expired.") from exc
    except jwt.InvalidTokenError as exc:
        logger.info("Rejected invalid %s token", expected_type)
        raise UnauthorizedError("The token is invalid.") from exc
    except Exception as exc:
        logger.exception("Failed to decode token")
        raise UnauthorizedError("The token is invalid.") from exc
