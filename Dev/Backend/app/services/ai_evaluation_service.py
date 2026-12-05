"""AI agent service: PII validation, scoring, escalation and job creation."""

from collections.abc import Callable
from datetime import datetime, timezone
from logging import getLogger
from uuid import uuid4

from app.errors import (
    AppError,
    ConflictError,
    InternalError,
    NotFoundError,
    UnprocessableError,
)
from app.models.entities import (
    AnswerSheetRecord,
    AnswerSheetSummary,
    EvaluationJob,
    Examination,
    Grade,
    PIIField,
    QuestionEvaluation,
    QuestionKey,
    ValidationIssue,
)
from app.models.enums import ExamStatus, JobStatus, PaperStatus
from app.repositories import (
    AnswerSheetRepository,
    EvaluationJobRepository,
    ExaminationRepository,
)

logger = getLogger(__name__)

Clock = Callable[[], datetime]

ELIGIBLE_STATUSES: frozenset[PaperStatus] = frozenset(
    {PaperStatus.UPLOADED, PaperStatus.VALIDATION_FAILED}
)


class AIEvaluationService:
    """Coordinate the AI validation/evaluation workflow.

    Use: Implements PII checks, escalation, scoring and job creation.
    Input: Examination, sheet and job repositories plus an optional clock.
    Return: Service instance used by the controller.
    """

    def __init__(
        self,
        examinations: ExaminationRepository,
        answer_sheets: AnswerSheetRepository,
        jobs: EvaluationJobRepository,
        clock: Clock | None = None,
    ) -> None:
        """Wire the service to its repositories.

        Use: Enables dependency injection and deterministic tests.
        Input: Repositories and an optional UTC clock.
        Return: None.
        """

        try:
            self._examinations = examinations
            self._answer_sheets = answer_sheets
            self._jobs = jobs
            self._clock = clock or (lambda: datetime.now(timezone.utc))
        except Exception as exc:
            logger.exception("Failed to initialise AI evaluation service")
            raise RuntimeError("Failed to initialise AI evaluation service") from exc

    def evaluate_examination(self, exam_id: str) -> EvaluationJob:
        """Evaluate all eligible sheets of an examination.

        Use: Backs the batch AI endpoint called after bulk upload.
        Input: exam_id (str).
        Return: EvaluationJob summary.
        """

        try:
            exam = self._get_exam_or_raise(exam_id)
            self._ensure_exam_ready(exam)
            sheets = self._answer_sheets.list_by_exam(exam_id)
            eligible = [sheet for sheet in sheets if sheet.status in ELIGIBLE_STATUSES]
            if not eligible:
                raise ConflictError(
                    "CONFLICT", "No answer sheets are eligible for AI evaluation."
                )

            escalated = 0
            for sheet in eligible:
                result = self._run_ai_agent(sheet, exam)
                if result.status is PaperStatus.VALIDATION_FAILED:
                    escalated += 1

            job = EvaluationJob(
                job_id=f"EVAL-{uuid4().hex[:8]}",
                status=JobStatus.COMPLETED,
                queued=len(eligible),
                skipped=len(sheets) - len(eligible),
                escalated_to_staff=escalated,
                created_at=self._now(),
            )
            return self._jobs.save(job)
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to evaluate examination %s", exam_id)
            raise InternalError(
                f"AI evaluation failed for examination {exam_id}."
            ) from exc

    def evaluate_sheet(self, sheet_id: str) -> AnswerSheetSummary:
        """Evaluate a single answer-sheet PDF.

        Use: Backs the single-PDF AI endpoint.
        Input: sheet_id (str).
        Return: Updated AnswerSheetSummary.
        """

        try:
            sheet = self._get_sheet_or_raise(sheet_id)
            if sheet.status not in ELIGIBLE_STATUSES:
                raise UnprocessableError(
                    "INVALID_STATUS_TRANSITION",
                    f"Answer sheet {sheet_id} cannot be evaluated from status "
                    f"'{sheet.status.value}'.",
                )
            exam = self._get_exam_or_raise(sheet.exam_id)
            self._ensure_exam_ready(exam)
            return self._run_ai_agent(sheet, exam).to_summary()
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to evaluate answer sheet %s", sheet_id)
            raise InternalError(f"AI evaluation failed for sheet {sheet_id}.") from exc

    def retry_validation(self, sheet_id: str) -> AnswerSheetSummary:
        """Re-run PII validation and evaluate when it passes.

        Use: Backs the retry endpoint for escalated sheets.
        Input: sheet_id (str).
        Return: Updated AnswerSheetSummary.
        """

        try:
            sheet = self._get_sheet_or_raise(sheet_id)
            if sheet.status is not PaperStatus.VALIDATION_FAILED:
                raise UnprocessableError(
                    "INVALID_STATUS_TRANSITION",
                    f"Only sheets in 'Validation Failed' status can be retried; "
                    f"'{sheet_id}' is '{sheet.status.value}'.",
                )
            exam = self._get_exam_or_raise(sheet.exam_id)
            self._ensure_exam_ready(exam)
            return self._run_ai_agent(sheet, exam).to_summary()
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to retry validation for %s", sheet_id)
            raise InternalError(
                f"Validation retry failed for sheet {sheet_id}."
            ) from exc

    def get_sheet(self, sheet_id: str) -> AnswerSheetRecord:
        """Fetch a sheet for polling.

        Use: Backs the answer-sheet polling endpoint.
        Input: sheet_id (str).
        Return: AnswerSheetRecord.
        """

        try:
            return self._get_sheet_or_raise(sheet_id)
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to fetch answer sheet %s", sheet_id)
            raise InternalError(f"Failed to fetch sheet {sheet_id}.") from exc

    def get_job(self, job_id: str) -> EvaluationJob:
        """Fetch a batch evaluation job.

        Use: Backs the job polling endpoint.
        Input: job_id (str).
        Return: EvaluationJob.
        """

        try:
            job = self._jobs.get(job_id)
            if job is None:
                raise NotFoundError(f"Evaluation job '{job_id}' was not found.")
            return job
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to fetch evaluation job %s", job_id)
            raise InternalError(f"Failed to fetch job {job_id}.") from exc

    def _run_ai_agent(
        self, sheet: AnswerSheetRecord, exam: Examination
    ) -> AnswerSheetRecord:
        """Run validation → escalation-or-scoring for one sheet.

        Use: Shared by single, batch and retry flows.
        Input: sheet record and examination.
        Return: Persisted record in its final status.
        """

        try:
            validating = self._answer_sheets.upsert(
                sheet.model_copy(
                    update={
                        "status": PaperStatus.VALIDATING,
                        "validation_note": "",
                        "validation_issues": [],
                    }
                )
            )

            issues = self._validate_pii(validating, exam)
            if issues:
                failed = validating.model_copy(
                    update={
                        "status": PaperStatus.VALIDATION_FAILED,
                        "escalated_to_staff": True,
                        "validation_issues": issues,
                        "validation_note": self._build_validation_note(issues),
                    }
                )
                return self._answer_sheets.upsert(failed)

            questions = self._score_answers(validating, exam)
            ai_marks = round(sum(question.awarded_marks for question in questions), 2)
            max_marks = round(sum(question.max_marks for question in questions), 2)
            percentage = round((ai_marks / max_marks) * 100, 2) if max_marks else 0.0

            evaluated = validating.model_copy(
                update={
                    "status": PaperStatus.AI_EVALUATED,
                    "questions": questions,
                    "ai_marks": ai_marks,
                    "max_marks": max_marks,
                    "percentage": percentage,
                    "grade": self._grade_for(percentage),
                    "validation_note": "Student details and all pages verified.",
                    "validation_issues": [],
                    "escalated_to_staff": False,
                }
            )
            self._answer_sheets.upsert(evaluated)

            pending = evaluated.model_copy(
                update={"status": PaperStatus.PENDING_STAFF_REVIEW}
            )
            return self._answer_sheets.upsert(pending)
        except AppError:
            raise
        except Exception as exc:
            logger.exception("AI agent failed for sheet %s", sheet.id)
            raise InternalError(f"AI agent failed for sheet {sheet.id}.") from exc

    def _validate_pii(
        self, sheet: AnswerSheetRecord, exam: Examination
    ) -> list[ValidationIssue]:
        """Compare extracted PII with the examination roster.

        Use: Escalates mismatches before any marks are produced.
        Input: sheet record and examination.
        Return: list[ValidationIssue] (empty when valid).
        """

        try:
            roster_entry = next(
                (entry for entry in exam.roster if entry.student_id == sheet.student_id),
                None,
            )
            if roster_entry is None:
                return [
                    ValidationIssue(
                        field="registerNumber",
                        expected="Student present on the examination roster",
                        detected=sheet.student_id,
                    )
                ]

            extracted = sheet.extracted_pii
            if extracted is None:
                return [
                    ValidationIssue(
                        field="name",
                        expected=roster_entry.name,
                        detected="Not detected",
                    )
                ]

            comparisons: list[tuple[PIIField, str, str | None]] = [
                ("name", roster_entry.name, extracted.name),
                (
                    "registerNumber",
                    roster_entry.register_number,
                    extracted.register_number,
                ),
                ("department", roster_entry.department, extracted.department),
                ("gradeLevel", roster_entry.grade_level, extracted.grade_level),
            ]
            issues: list[ValidationIssue] = []
            for field, expected, detected in comparisons:
                if self._normalise(expected) != self._normalise(detected):
                    issues.append(
                        ValidationIssue(
                            field=field,
                            expected=expected,
                            detected=detected or "Not detected",
                        )
                    )
            return issues
        except AppError:
            raise
        except Exception as exc:
            logger.exception("PII validation failed for sheet %s", sheet.id)
            raise InternalError(f"PII validation failed for {sheet.id}.") from exc

    def _score_answers(
        self, sheet: AnswerSheetRecord, exam: Examination
    ) -> list[QuestionEvaluation]:
        """Score every question against the answer key.

        Use: Produces deterministic question marks and feedback.
        Input: sheet record and examination.
        Return: list[QuestionEvaluation].
        """

        try:
            evaluations: list[QuestionEvaluation] = []
            for key in exam.questions:
                answer = sheet.answers.get(key.id, "")
                awarded_marks, feedback = self._score_question(key, answer)
                evaluations.append(
                    QuestionEvaluation(
                        id=key.id,
                        question=key.question,
                        student_answer=answer.strip() or "No answer detected.",
                        expected_answer=key.expected_answer,
                        ai_feedback=feedback,
                        max_marks=key.max_marks,
                        awarded_marks=awarded_marks,
                    )
                )
            return evaluations
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Scoring failed for sheet %s", sheet.id)
            raise InternalError(f"Scoring failed for sheet {sheet.id}.") from exc

    def _score_question(self, key: QuestionKey, answer: str) -> tuple[float, str]:
        """Score one answer by rubric-keyword coverage.

        Use: Keeps POC scoring deterministic and explainable.
        Input: question key and extracted answer.
        Return: (awarded_marks, feedback).
        """

        try:
            if not answer.strip():
                return 0.0, "No answer was detected for this question."

            normalised_answer = self._normalise(answer)
            matched = [
                keyword
                for keyword in key.keywords
                if self._normalise(keyword) in normalised_answer
            ]
            expected_total = len(key.keywords)
            ratio = len(matched) / expected_total if expected_total else 0.0
            awarded = min(key.max_marks, round(key.max_marks * ratio * 2) / 2)

            if expected_total and len(matched) == expected_total:
                feedback = (
                    f"Matched all {expected_total} key concepts from the answer key. "
                    "Well-structured response."
                )
            else:
                feedback = (
                    f"Matched {len(matched)} of {expected_total} key concepts. "
                    "Review the expected answer for any missing ideas."
                )
            return awarded, feedback
        except Exception as exc:
            logger.exception("Failed to score question %s", key.id)
            raise InternalError(f"Failed to score question {key.id}.") from exc

    def _grade_for(self, percentage: float) -> Grade:
        """Map a percentage to the grade letter and tone.

        Use: Keeps server grades aligned with the UI thresholds.
        Input: percentage (float).
        Return: Grade.
        """

        try:
            if percentage >= 90:
                return Grade(grade="A+", tone="mint")
            if percentage >= 80:
                return Grade(grade="A", tone="mint")
            if percentage >= 70:
                return Grade(grade="B", tone="primary")
            if percentage >= 60:
                return Grade(grade="C", tone="amber")
            if percentage >= 50:
                return Grade(grade="D", tone="amber")
            return Grade(grade="F", tone="rose")
        except Exception as exc:
            logger.exception("Failed to derive grade for %.2f", percentage)
            raise InternalError("Failed to derive grade.") from exc

    def _build_validation_note(self, issues: list[ValidationIssue]) -> str:
        """Build the staff-facing escalation note.

        Use: Explains which PII fields failed.
        Input: list[ValidationIssue].
        Return: Note (str).
        """

        try:
            details = "; ".join(
                f"{issue.field} (expected '{issue.expected}', detected "
                f"'{issue.detected}')"
                for issue in issues
            )
            return (
                f"PII mismatch detected: {details}. Escalated to staff for manual "
                "verification."
            )
        except Exception as exc:
            logger.exception("Failed to build validation note")
            raise InternalError("Failed to build validation note.") from exc

    def _ensure_exam_ready(self, exam: Examination) -> None:
        """Guard that an examination can be evaluated.

        Use: Rejects draft exams or missing answer keys.
        Input: exam (Examination).
        Return: None; raises UnprocessableError when not ready.
        """

        try:
            if exam.status is ExamStatus.DRAFT or not exam.questions:
                raise UnprocessableError(
                    "EXAM_NOT_READY",
                    f"Examination '{exam.id}' is not ready for AI evaluation.",
                )
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to check readiness for exam %s", exam.id)
            raise InternalError(
                f"Failed to check readiness for exam {exam.id}."
            ) from exc

    def _get_exam_or_raise(self, exam_id: str) -> Examination:
        """Load an examination or raise 404.

        Use: Reusable not-found handling.
        Input: exam_id (str).
        Return: Examination.
        """

        try:
            exam = self._examinations.get(exam_id)
            if exam is None:
                raise NotFoundError(f"Examination '{exam_id}' was not found.")
            return exam
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to load examination %s", exam_id)
            raise InternalError(f"Failed to load examination {exam_id}.") from exc

    def _get_sheet_or_raise(self, sheet_id: str) -> AnswerSheetRecord:
        """Load an answer sheet or raise 404.

        Use: Reusable not-found handling.
        Input: sheet_id (str).
        Return: AnswerSheetRecord.
        """

        try:
            sheet = self._answer_sheets.get(sheet_id)
            if sheet is None:
                raise NotFoundError(f"Answer sheet '{sheet_id}' was not found.")
            return sheet
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to load answer sheet %s", sheet_id)
            raise InternalError(f"Failed to load sheet {sheet_id}.") from exc

    def _normalise(self, value: str | None) -> str:
        """Normalise text for comparison.

        Use: Case/whitespace-insensitive PII and keyword matching.
        Input: value (str | None).
        Return: Normalised str.
        """

        try:
            if value is None:
                return ""
            return " ".join(value.split()).casefold()
        except Exception as exc:
            logger.exception("Failed to normalise value")
            raise InternalError("Failed to normalise value.") from exc

    def _now(self) -> datetime:
        """Return the current UTC timestamp.

        Use: Centralises time access for deterministic tests.
        Input: None.
        Return: timezone-aware datetime.
        """

        try:
            return self._clock()
        except Exception as exc:
            logger.exception("Failed to read the service clock")
            raise InternalError("Failed to read the service clock.") from exc
