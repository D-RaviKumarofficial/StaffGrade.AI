"""Persistence layer for StaffGrade.AI."""

from app.repositories.answer_sheet_repository import (
    AnswerSheetRepository,
    InMemoryAnswerSheetRepository,
)
from app.repositories.evaluation_job_repository import (
    EvaluationJobRepository,
    InMemoryEvaluationJobRepository,
)
from app.repositories.examination_repository import (
    ExaminationRepository,
    InMemoryExaminationRepository,
)
from app.repositories.staff_repository import (
    InMemoryStaffRepository,
    StaffRepository,
)
from app.repositories.student_repository import (
    InMemoryStudentRepository,
    StudentRepository,
)
from app.repositories.user_repository import (
    InMemoryRefreshTokenRepository,
    InMemoryUserRepository,
    RefreshSession,
    RefreshTokenRepository,
    UserRepository,
)

__all__ = [
    "AnswerSheetRepository",
    "EvaluationJobRepository",
    "ExaminationRepository",
    "InMemoryAnswerSheetRepository",
    "InMemoryEvaluationJobRepository",
    "InMemoryExaminationRepository",
    "InMemoryRefreshTokenRepository",
    "InMemoryStaffRepository",
    "InMemoryStudentRepository",
    "InMemoryUserRepository",
    "RefreshSession",
    "RefreshTokenRepository",
    "StaffRepository",
    "StudentRepository",
    "UserRepository",
]
