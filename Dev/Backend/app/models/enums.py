"""Enumerations shared by domain models and API responses."""

from enum import Enum


class PaperStatus(str, Enum):
    """Lifecycle status of an answer sheet.

    Use:
        Tracks an answer sheet from upload through AI evaluation and staff approval.
    Input:
        A string value matching one of the members (e.g. ``"Pending Staff Review"``).
    Return:
        A string-compatible enum member.
    """

    UPLOADED = "Uploaded"
    VALIDATING = "Validating"
    VALIDATION_FAILED = "Validation Failed"
    AI_EVALUATED = "AI Evaluated"
    PENDING_STAFF_REVIEW = "Pending Staff Review"
    APPROVED = "Approved"
    PUBLISHED = "Published"


class ExamStatus(str, Enum):
    """Lifecycle status of an examination.

    Use:
        Indicates whether an examination can accept uploads/evaluation.
    Input:
        A string value matching one of the members.
    Return:
        A string-compatible enum member.
    """

    DRAFT = "Draft"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"


class AccountStatus(str, Enum):
    """Lifecycle status of a staff or student account.

    Use:
        Controls visibility and whether a user may authenticate.
    Input:
        A string value matching one of the members.
    Return:
        A string-compatible enum member.
    """

    ACTIVE = "Active"
    INACTIVE = "Inactive"
    ON_LEAVE = "On Leave"


class JobStatus(str, Enum):
    """Execution status of an asynchronous AI evaluation job.

    Use:
        Reported by the batch evaluation endpoint and the job polling endpoint.
    Input:
        A string value matching one of the members.
    Return:
        A string-compatible enum member.
    """

    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
