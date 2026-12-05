"""Success/error envelopes that wrap every HTTP response."""

from datetime import datetime
from typing import Any, Generic, Literal, TypeVar

from app.models.base import APIModel

DataT = TypeVar("DataT")


class PaginationMeta(APIModel):
    """Pagination metadata for collection responses.

    Use: Attach page/count information to list envelopes.
    Input: page, page size, total items and total pages.
    Return: Validated pagination metadata.
    """

    page: int
    page_size: int
    total: int
    total_pages: int


class SuccessEnvelope(APIModel, Generic[DataT]):
    """Standard success envelope used by every 2xx response.

    Use:
        Wraps the endpoint payload so clients can check ``success`` before reading
        ``data``.
    Input:
        The endpoint payload assigned to ``data`` and optional pagination metadata.
    Return:
        A validated success envelope.
    """

    success: Literal[True] = True
    data: DataT
    meta: PaginationMeta | None = None


class ErrorDetail(APIModel):
    """Machine-readable details of a failed request.

    Use:
        Nested inside :class:`ApiError` to carry the error code, message, optional
        field details, correlation id and timestamp.
    Input:
        Error code/message, optional details, request id and timestamp.
    Return:
        A validated error-detail payload.
    """

    code: str
    message: str
    details: list[dict[str, Any]] | None = None
    request_id: str
    timestamp: datetime


class ApiError(APIModel):
    """Standard error envelope used by every 4xx/5xx response.

    Use:
        Returned by the global exception handler so all failures share one shape.
    Input:
        The :class:`ErrorDetail` describing the failure.
    Return:
        A validated error envelope.
    """

    success: Literal[False] = False
    error: ErrorDetail
