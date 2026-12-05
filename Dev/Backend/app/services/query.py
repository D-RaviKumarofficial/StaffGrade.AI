"""Collection filtering, sorting and pagination helpers."""

import re
from datetime import date, datetime
from logging import getLogger
from typing import Any, TypeVar

from app.schemas import PaginationMeta

logger = getLogger(__name__)

ItemT = TypeVar("ItemT")


def to_snake(field: str) -> str:
    """Convert a camelCase field name to snake_case.

    Use: Maps API sort fields onto Python model attributes.
    Input: field (str).
    Return: snake_case field name.
    """

    try:
        return re.sub(r"(?<!^)(?=[A-Z])", "_", field).lower()
    except Exception as exc:
        logger.exception("Failed to convert field name")
        raise RuntimeError("Failed to convert field name") from exc


def sort_items(
    items: list[ItemT],
    sort: str | None,
    default_field: str,
) -> list[ItemT]:
    """Sort model instances by an API field.

    Use: Supports ``sort=name`` and ``sort=-createdAt``.
    Input: items, sort expression and default field.
    Return: Sorted list.
    """

    try:
        expression = (sort or f"-{default_field}").strip()
        descending = expression.startswith("-")
        field = to_snake(expression.lstrip("-"))
        if not field or not all(hasattr(item, field) for item in items):
            field = default_field
            descending = True

        def key(item: ItemT) -> tuple[bool, Any]:
            value = getattr(item, field, None)
            if value is None:
                return True, ""
            if isinstance(value, (datetime, date)):
                return False, value.isoformat()
            if isinstance(value, (int, float)):
                return False, value
            return False, str(value).casefold()

        return sorted(items, key=key, reverse=descending)
    except Exception as exc:
        logger.exception("Failed to sort items")
        raise RuntimeError("Failed to sort items") from exc


def paginate(
    items: list[ItemT],
    page: int,
    page_size: int,
) -> tuple[list[ItemT], PaginationMeta]:
    """Slice a collection and build pagination metadata.

    Use: Backs every paginated list endpoint.
    Input: items, page and page size.
    Return: (page items, PaginationMeta).
    """

    try:
        total = len(items)
        total_pages = max(1, (total + page_size - 1) // page_size)
        start = (page - 1) * page_size
        meta = PaginationMeta(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
        )
        return items[start : start + page_size], meta
    except Exception as exc:
        logger.exception("Failed to paginate items")
        raise RuntimeError("Failed to paginate items") from exc


def matches_search(values: list[str | None], search: str | None) -> bool:
    """Check whether any value contains the search term.

    Use: Implements case-insensitive list search.
    Input: candidate values and search term.
    Return: True when a value matches.
    """

    try:
        if not search:
            return True
        needle = search.strip().casefold()
        if not needle:
            return True
        return any(needle in (value or "").casefold() for value in values)
    except Exception as exc:
        logger.exception("Failed to apply search")
        raise RuntimeError("Failed to apply search") from exc
