"""FastAPI application entry point for the StaffGrade.AI AI endpoints."""

import logging
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.controllers import router as ai_router
from app.errors import AppError
from app.schemas import ApiError, ErrorDetail

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="StaffGrade.AI — AI Evaluation API",
    version="1.0.0",
    description=(
        "AI agent endpoints for answer-sheet validation and evaluation. "
        "PII mismatches are escalated to staff before scoring; clean sheets are "
        "scored and queued for staff approval. Uses in-memory seed data "
        "(EXM-3001 / SHT-5001..SHT-5005)."
    ),
)

app.include_router(ai_router, prefix="/v1")


def _fallback_error_response() -> JSONResponse:
    """Build a minimal 500 response when the error envelope itself fails.

    Use: Last-resort fallback for the exception handlers.
    Input: None.
    Return: JSONResponse (500).
    """

    try:
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "success": False,
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "An unexpected server error occurred.",
                },
            },
        )
    except Exception:
        logger.critical("Failed to build fallback error response")
        return JSONResponse(status_code=500, content={"success": False})


def _error_response(
    status_code: int,
    code: str,
    message: str,
    details: list[dict[str, Any]] | None = None,
) -> JSONResponse:
    """Build a standard ApiError JSON response.

    Use: Ensures all failures share the API envelope.
    Input: status_code, code, message, optional details.
    Return: JSONResponse matching the ApiError schema.
    """

    try:
        payload = ApiError(
            error=ErrorDetail(
                code=code,
                message=message,
                details=details,
                request_id=f"req_{uuid4().hex[:8]}",
                timestamp=datetime.now(timezone.utc),
            )
        )
        return JSONResponse(
            status_code=status_code,
            content=payload.model_dump(mode="json", by_alias=True),
        )
    except Exception:
        logger.exception("Failed to build error response for code %s", code)
        return _fallback_error_response()


@app.exception_handler(AppError)
async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
    """Map a domain AppError to the API envelope.

    Use: Central handler for 404/409/422/500/503 outcomes.
    Input: request and AppError.
    Return: JSONResponse with the mapped status/code.
    """

    try:
        return _error_response(exc.status_code, exc.code, exc.message, exc.details)
    except Exception:
        logger.exception("Failed to handle application error")
        return _fallback_error_response()


@app.exception_handler(RequestValidationError)
async def handle_request_validation_error(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Map FastAPI validation failures to VALIDATION_ERROR.

    Use: Keeps 400 responses consistent with the contract.
    Input: request and RequestValidationError.
    Return: JSONResponse (400) with field details.
    """

    try:
        details = [
            {
                "field": ".".join(str(part) for part in error.get("loc", [])),
                "issue": str(error.get("msg", "Invalid value.")),
            }
            for error in exc.errors()
        ]
        return _error_response(
            status.HTTP_400_BAD_REQUEST,
            "VALIDATION_ERROR",
            "One or more request fields are invalid.",
            details,
        )
    except Exception:
        logger.exception("Failed to handle request validation error")
        return _fallback_error_response()


@app.exception_handler(Exception)
async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
    """Map unexpected exceptions to a generic 500.

    Use: Prevents internal details leaking and stabilises the envelope.
    Input: request and unhandled Exception.
    Return: JSONResponse (500, INTERNAL_ERROR).
    """

    try:
        return _error_response(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "INTERNAL_ERROR",
            "An unexpected server error occurred.",
        )
    except Exception:
        logger.exception("Failed to handle unexpected error")
        return _fallback_error_response()


@app.get("/health", tags=["Health"], summary="Health check")
@app.get("/v1/health", tags=["Health"], summary="Health check")
def health() -> dict[str, str]:
    """Report service liveness.

    Use: Unauthenticated probe for local/container health checks.
    Input: None.
    Return: {"status": "ok"}.
    """

    try:
        return {"status": "ok"}
    except Exception:
        logger.exception("Health check failed")
        raise
