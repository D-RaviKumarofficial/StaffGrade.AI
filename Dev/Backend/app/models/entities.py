"""Domain entities and API payloads for the AI evaluation service."""

from datetime import date, datetime, timezone
from logging import getLogger
from typing import Any, Literal

from pydantic import Field

from app.models.base import APIModel
from app.models.enums import AccountStatus, ExamStatus, JobStatus, PaperStatus

logger = getLogger(__name__)

GradeLetter = Literal["A+", "A", "B", "C", "D", "F"]
GradeTone = Literal["mint", "primary", "amber", "rose"]
PIIField = Literal["name", "registerNumber", "department", "gradeLevel"]


class StudentPII(APIModel):
    """Student identity used as PII source of truth.

    Use: Compared with details extracted from an answer sheet.
    Input: student_id, name, register_number, department, grade_level.
    Return: Validated roster entry.
    """

    student_id: str
    name: str
    register_number: str
    department: str
    grade_level: str


class ExtractedPII(APIModel):
    """Identity fields detected on an answer-sheet PDF.

    Use: Compared field-by-field with StudentPII before scoring.
    Input: name, register_number, department, grade_level.
    Return: Validated extraction result.
    """

    name: str | None = None
    register_number: str | None = None
    department: str | None = None
    grade_level: str | None = None


class ValidationIssue(APIModel):
    """A single PII mismatch found during validation.

    Use: Shows staff which detail failed and why.
    Input: field, expected value, detected value.
    Return: Validated validation-issue payload.
    """

    field: PIIField
    expected: str
    detected: str


class Grade(APIModel):
    """Letter grade with a UI colour hint.

    Use: Attached to evaluated and published results.
    Input: grade letter, tone.
    Return: Validated grade payload.
    """

    grade: GradeLetter
    tone: GradeTone


class QuestionKey(APIModel):
    """Answer-key/rubric entry for one question.

    Use: Gives the AI agent marks and keywords for scoring.
    Input: id, question, expected_answer, max_marks, keywords.
    Return: Validated answer-key entry.
    """

    id: int
    question: str
    expected_answer: str
    max_marks: float = Field(gt=0)
    keywords: list[str] = Field(default_factory=list)


class FileMeta(APIModel):
    """Metadata for an uploaded assessment document.

    Use: Describes question papers, answer keys and rubrics without storing bytes.
    Input: file name, URL, MIME type, size and upload timestamp.
    Return: Validated file metadata.
    """

    file_name: str
    file_url: str
    mime_type: str = "application/pdf"
    size_bytes: int = Field(ge=0)
    uploaded_at: datetime


class ExaminationStats(APIModel):
    """Aggregate answer-sheet statistics for one examination.

    Use: Attached to examination detail responses.
    Input: counts and average percentage.
    Return: Validated examination statistics.
    """

    total_sheets: int = 0
    evaluated_sheets: int = 0
    pending_review: int = 0
    published: int = 0
    average_percentage: int = 0


class Examination(APIModel):
    """Examination metadata, answer key and roster.

    Use: Supplies questions/rubric and roster/PII to the AI agent.
    Input: exam fields, questions, roster.
    Return: Validated examination aggregate.
    """

    id: str
    name: str
    subject: str
    department: str
    grade_level: str
    exam_date: date
    max_marks: float = Field(gt=0)
    staff_id: str
    staff_name: str = ""
    status: ExamStatus
    question_paper: FileMeta | None = None
    answer_key: FileMeta | None = None
    rubric: FileMeta | None = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    questions: list[QuestionKey] = Field(default_factory=list, exclude=True)
    roster: list[StudentPII] = Field(default_factory=list, exclude=True)


class ExaminationDetail(Examination):
    """Examination response enriched with aggregate statistics.

    Use: Returned by the examination detail endpoint.
    Input: examination fields plus stats.
    Return: Validated examination detail.
    """

    stats: ExaminationStats | None = None


class QuestionEvaluation(APIModel):
    """Question-wise AI evaluation result.

    Use: Returned in sheets and shown as per-question feedback.
    Input: question/answer text, feedback, marks.
    Return: Validated question-evaluation payload.
    """

    id: int
    question: str
    student_answer: str
    expected_answer: str
    ai_feedback: str
    max_marks: float = Field(ge=0)
    awarded_marks: float = Field(ge=0)


class AnswerSheetSummary(APIModel):
    """Lightweight answer-sheet representation.

    Use: Returned by evaluate/retry endpoints without question detail.
    Input: sheet metadata, totals, validation state, timestamps.
    Return: Validated answer-sheet summary.
    """

    id: str
    exam_id: str
    exam_name: str | None = None
    subject: str | None = None
    student_id: str
    student_name: str
    register_number: str
    file_name: str
    status: PaperStatus
    ai_marks: float = 0
    max_marks: float = 0
    percentage: float = Field(default=0, ge=0, le=100)
    grade: Grade | None = None
    validation_note: str = ""
    validation_issues: list[ValidationIssue] = Field(default_factory=list)
    escalated_to_staff: bool = False
    uploaded_at: datetime
    reviewed_at: datetime | None = None
    published_at: datetime | None = None


class AnswerSheetDetail(AnswerSheetSummary):
    """Full answer-sheet representation.

    Use: Returned by the polling endpoint for staff review.
    Input: summary fields plus questions and staff comment.
    Return: Validated answer-sheet detail.
    """

    questions: list[QuestionEvaluation] = Field(default_factory=list)
    staff_comment: str = ""


class AnswerSheetRecord(AnswerSheetDetail):
    """Internal answer sheet with AI input fields hidden from HTTP.

    Use: Persisted by the repository and consumed by the AI service.
    Input: detail fields plus answers and extracted_pii.
    Return: Validated internal record.
    """

    answers: dict[int, str] = Field(default_factory=dict, exclude=True)
    extracted_pii: ExtractedPII | None = Field(default=None, exclude=True)

    def to_summary(self) -> AnswerSheetSummary:
        """Project the record onto the public summary.

        Use: Keeps raw answers/PII out of evaluate responses.
        Input: Current record.
        Return: AnswerSheetSummary.
        """

        try:
            return AnswerSheetSummary.model_validate(self)
        except Exception as exc:
            logger.exception("Failed to project answer sheet %s to summary", self.id)
            raise RuntimeError(f"Failed to build summary for {self.id}") from exc

    def to_detail(self) -> AnswerSheetDetail:
        """Project the record onto the public detail.

        Use: Keeps raw answers/PII out of polling responses.
        Input: Current record.
        Return: AnswerSheetDetail.
        """

        try:
            return AnswerSheetDetail.model_validate(self)
        except Exception as exc:
            logger.exception("Failed to project answer sheet %s to detail", self.id)
            raise RuntimeError(f"Failed to build detail for {self.id}") from exc


class EvaluationJob(APIModel):
    """Batch AI evaluation job summary.

    Use: Returned by batch evaluation and job polling.
    Input: job id, status, counts, created_at.
    Return: Validated evaluation-job payload.
    """

    job_id: str
    status: JobStatus
    queued: int = Field(ge=0)
    skipped: int = Field(ge=0)
    escalated_to_staff: int = Field(ge=0)
    created_at: datetime


class User(APIModel):
    """Authenticated user profile.

    Use: Returned by login and the current-user endpoint.
    Input: identity, role and optional linked staff/student id.
    Return: Validated user payload.
    """

    id: str
    name: str
    email: str
    role: Literal["admin", "staff", "student"]
    linked_id: str | None = None
    avatar_color: str = "bg-primary-100 text-primary-700"


class UserRecord(User):
    """Internal user record with secrets excluded from responses.

    Use: Backs authentication and role checks.
    Input: user fields plus password hash and account status.
    Return: Validated internal user record.
    """

    password_hash: str = Field(exclude=True)
    status: AccountStatus = AccountStatus.ACTIVE


class TokenPair(APIModel):
    """Access and refresh token pair.

    Use: Returned by login and refresh.
    Input: token strings, type and access lifetime.
    Return: Validated token pair.
    """

    access_token: str
    refresh_token: str
    token_type: Literal["Bearer"] = "Bearer"
    expires_in: int = 3600


class LoginRequest(APIModel):
    """Credentials supplied to the login endpoint.

    Use: Authenticates a user by email, password and selected role.
    Input: email, password and role.
    Return: Validated login request.
    """

    email: str
    password: str = Field(min_length=6)
    role: Literal["admin", "staff", "student"]


class RefreshRequest(APIModel):
    """Refresh token supplied to the refresh endpoint.

    Use: Exchanges a refresh token for a new token pair.
    Input: refresh token.
    Return: Validated refresh request.
    """

    refresh_token: str


class LoginResponse(TokenPair):
    """Login response containing the token pair and user profile.

    Use: Returned after successful authentication.
    Input: token fields plus user.
    Return: Validated login response.
    """

    user: User


class StaffMember(APIModel):
    """Faculty/staff directory record.

    Use: Returned by staff directory endpoints.
    Input: identity, department, designation and status.
    Return: Validated staff member.
    """

    id: str
    name: str
    email: str
    department: str
    designation: str
    status: AccountStatus
    assigned_student_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StaffMemberDetail(StaffMember):
    """Staff member response enriched with assigned students.

    Use: Returned by the staff detail endpoint.
    Input: staff fields plus assigned students.
    Return: Validated staff member detail.
    """

    assigned_students: list["Student"] = Field(default_factory=list)


class Student(APIModel):
    """Student directory record.

    Use: Returned by student endpoints and rosters.
    Input: identity, department, grade, staff assignment and status.
    Return: Validated student.
    """

    id: str
    name: str
    email: str
    department: str
    grade_level: str
    assigned_staff_id: str | None = None
    assigned_staff_name: str | None = None
    status: AccountStatus
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StudentDetail(Student):
    """Student response enriched with examinations and result summary.

    Use: Returned by the student detail endpoint.
    Input: student fields plus examinations and summary.
    Return: Validated student detail.
    """

    examinations: list[Examination] = Field(default_factory=list)
    result_summary: dict[str, Any] = Field(default_factory=dict)


class RosterEntry(APIModel):
    """Student eligible to sit an examination.

    Use: Returned by the examination roster endpoint.
    Input: student identity plus answer-sheet presence.
    Return: Validated roster entry.
    """

    student_id: str
    name: str
    department: str
    grade_level: str
    has_answer_sheet: bool = False


class StudentResult(APIModel):
    """Published result as visible to a student.

    Use: Returned by the student result endpoints.
    Input: result metadata, totals, grade and question feedback.
    Return: Validated student result.
    """

    id: str
    exam_id: str
    exam_name: str | None = None
    subject: str
    exam_date: date | None = None
    student_id: str
    register_number: str
    ai_marks: float = 0
    max_marks: float = 0
    percentage: float = Field(default=0, ge=0, le=100)
    grade: Grade
    questions: list[QuestionEvaluation] = Field(default_factory=list)
    staff_comment: str = ""
    published_at: datetime


class RejectedUpload(APIModel):
    """A bulk-upload file that could not be accepted.

    Use: Reported alongside successful uploads.
    Input: file name and rejection reason.
    Return: Validated rejection entry.
    """

    file_name: str
    reason: str


class UploadTotals(APIModel):
    """Bulk-upload totals.

    Use: Summarises accepted and rejected files.
    Input: uploaded and rejected counts.
    Return: Validated totals.
    """

    uploaded: int = 0
    rejected: int = 0


class BulkUploadResult(APIModel):
    """Result of a bulk answer-sheet upload.

    Use: Returned by the bulk upload endpoint.
    Input: created sheets, rejected files, totals and optional AI job.
    Return: Validated bulk-upload result.
    """

    created: list[AnswerSheetSummary] = Field(default_factory=list)
    rejected: list[RejectedUpload] = Field(default_factory=list)
    totals: UploadTotals = Field(default_factory=UploadTotals)
    evaluation: EvaluationJob | None = None


class ReviewRequest(APIModel):
    """Staff review changes for an answer sheet.

    Use: Saves edited question marks/feedback and a staff comment.
    Input: question evaluations and staff comment.
    Return: Validated review request.
    """

    questions: list[QuestionEvaluation] = Field(min_length=1)
    staff_comment: str = Field(default="", max_length=2000)


class CreateStudentRequest(APIModel):
    """Payload for creating a student.

    Use: Validates the admin student-create form.
    Input: name, email, department, grade, staff assignment and status.
    Return: Validated create request.
    """

    name: str = Field(min_length=2)
    email: str
    department: str
    grade_level: str
    assigned_staff_id: str | None = None
    status: AccountStatus


class UpdateStudentRequest(APIModel):
    """Payload for partially updating a student.

    Use: Validates the admin student-edit form.
    Input: optional student fields.
    Return: Validated update request.
    """

    name: str | None = Field(default=None, min_length=2)
    email: str | None = None
    department: str | None = None
    grade_level: str | None = None
    assigned_staff_id: str | None = None
    status: AccountStatus | None = None


class CreateStaffRequest(APIModel):
    """Payload for creating a staff member.

    Use: Validates the admin staff-create form.
    Input: name, email, department, designation and status.
    Return: Validated create request.
    """

    name: str = Field(min_length=2)
    email: str
    department: str
    designation: str
    status: AccountStatus


class UpdateStaffRequest(APIModel):
    """Payload for partially updating a staff member.

    Use: Validates the admin staff-edit form.
    Input: optional staff fields.
    Return: Validated update request.
    """

    name: str | None = Field(default=None, min_length=2)
    email: str | None = None
    department: str | None = None
    designation: str | None = None
    status: AccountStatus | None = None


class CreateExaminationRequest(APIModel):
    """Payload for creating an examination.

    Use: Validates the staff examination-create form.
    Input: name, subject, department, grade, date and maximum marks.
    Return: Validated create request.
    """

    name: str = Field(min_length=3)
    subject: str
    department: str
    grade_level: str
    exam_date: date
    max_marks: int = Field(ge=1, le=1000)


class UpdateExaminationRequest(APIModel):
    """Payload for partially updating an examination.

    Use: Validates the staff examination-edit form.
    Input: optional examination fields.
    Return: Validated update request.
    """

    name: str | None = Field(default=None, min_length=3)
    subject: str | None = None
    department: str | None = None
    grade_level: str | None = None
    exam_date: date | None = None
    max_marks: int | None = Field(default=None, ge=1, le=1000)
    status: ExamStatus | None = None


class AssignStaffRequest(APIModel):
    """Payload for assigning or unassigning staff to a student.

    Use: Validates the student staff-assignment form.
    Input: staff id or null.
    Return: Validated assignment request.
    """

    assigned_staff_id: str | None = None
