"""Shared Pydantic base model configuration."""

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class APIModel(BaseModel):
    """Base model that exposes snake_case Python attributes as camelCase JSON.

    Use:
        Inherited by every domain/API model so the Python code stays idiomatic
        (snake_case) while the HTTP contract matches the frontend (camelCase).
    Input:
        Field values supplied either by their Python name or their camelCase alias.
    Return:
        A validated, immutable-by-convention Pydantic model instance.
    """

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )
