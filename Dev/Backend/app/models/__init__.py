"""Domain and API entity models for the AI evaluation service."""

from app.models.base import APIModel
from app.models.enums import ExamStatus, JobStatus, PaperStatus
from app.models.entities import (
    AnswerSheetDetail,
    AnswerSheetRecord,
    AnswerSheetSummary,
    EvaluationJob,
    Examination,
    ExtractedPII,
    Grade,
    QuestionEvaluation,
    QuestionKey,
    StudentPII,
    ValidationIssue,
)

__all__ = [
    "APIModel",
    "AnswerSheetDetail",
    "AnswerSheetRecord",
    "AnswerSheetSummary",
    "EvaluationJob",
    "ExamStatus",
    "Examination",
    "ExtractedPII",
    "Grade",
    "JobStatus",
    "PaperStatus",
    "QuestionEvaluation",
    "QuestionKey",
    "StudentPII",
    "ValidationIssue",
]
