"""Student directory, assignment and profile services."""

from collections.abc import Callable
from datetime import datetime, timezone
from logging import getLogger
from typing import Any

from app.errors import (
    AppError,
    BadRequestError,
    ConflictError,
    ForbiddenError,
    InternalError,
    NotFoundError,
)
from app.models.entities import (
    CreateStudentRequest,
    Student,
    StudentDetail,
    UpdateStudentRequest,
    User,
    UserRecord,
)
from app.models.enums import AccountStatus, PaperStatus
from app.repositories import (
    AnswerSheetRepository,
    ExaminationRepository,
    StaffRepository,
    StudentRepository,
    UserRepository,
)
from app.schemas import PaginationMeta
from app.security import hash_password
from app.services.query import matches_search, paginate, sort_items

logger = getLogger(__name__)

Clock = Callable[[], datetime]


class StudentService:
    """Manage student records, assignments and profiles.

    Use: Backs the student directory and profile endpoints.
    Input: Student, staff, exam, sheet and user repositories.
    Return: Service instance.
    """

    def __init__(
        self,
        students: StudentRepository,
        staff: StaffRepository,
        examinations: ExaminationRepository,
        answer_sheets: AnswerSheetRepository,
        users: UserRepository,
        clock: Clock | None = None,
    ) -> None:
        """Wire the service to its repositories.

        Use: Enables dependency injection.
        Input: repositories and optional UTC clock.
        Return: None.
        """

        try:
            self._students = students
            self._staff = staff
            self._examinations = examinations
            self._answer_sheets = answer_sheets
            self._users = users
            self._clock = clock or (lambda: datetime.now(timezone.utc))
        except Exception as exc:
            logger.exception("Failed to initialise student service")
            raise RuntimeError("Failed to initialise student service") from exc

    def list_students(
        self,
        user: User,
        page: int,
        page_size: int,
        search: str | None,
        sort: str | None,
        department: str | None,
        grade_level: str | None,
        status: AccountStatus | None,
        assigned_staff_id: str | None,
    ) -> tuple[list[Student], PaginationMeta]:
        """List students visible to the caller.

        Use: Admin sees all students; staff sees assigned students only.
        Input: user and list filters.
        Return: (students, pagination metadata).
        """

        try:
            self._require_admin_or_staff(user)
            items = self._students.list_all()
            if user.role == "staff":
                items = [
                    student
                    for student in items
                    if student.assigned_staff_id == user.linked_id
                ]
            if department:
                items = [
                    student
                    for student in items
                    if student.department.casefold() == department.casefold()
                ]
            if grade_level:
                items = [
                    student
                    for student in items
                    if student.grade_level.casefold() == grade_level.casefold()
                ]
            if status:
                items = [student for student in items if student.status is status]
            if assigned_staff_id:
                items = [
                    student
                    for student in items
                    if student.assigned_staff_id == assigned_staff_id
                ]
            items = [
                student
                for student in items
                if matches_search(
                    [student.name, student.email, student.department, student.grade_level],
                    search,
                )
            ]
            items = sort_items(items, sort or "name", "name")
            page_items, meta = paginate(items, page, page_size)
            return [self._public_student(student) for student in page_items], meta
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to list students")
            raise InternalError("Failed to list students.") from exc

    def get_student(self, user: User, student_id: str) -> StudentDetail:
        """Fetch a student profile.

        Use: Admin/staff directory detail and self-profile.
        Input: user and student_id.
        Return: StudentDetail.
        """

        try:
            student = self._get_or_raise(student_id)
            if user.role == "staff" and student.assigned_staff_id != user.linked_id:
                raise ForbiddenError("This student is not assigned to you.")
            if user.role == "student" and student.id != user.linked_id:
                raise ForbiddenError("You can only view your own profile.")
            if user.role not in {"admin", "staff", "student"}:
                raise ForbiddenError()

            exams = [
                exam
                for exam in self._examinations.list_all()
                if exam.department.casefold() == student.department.casefold()
            ]
            published = [
                sheet
                for sheet in self._answer_sheets.list_by_student(student.id)
                if sheet.status is PaperStatus.PUBLISHED
            ]
            percentages = [sheet.percentage for sheet in published]
            grades = [sheet.grade.grade for sheet in published if sheet.grade]
            summary: dict[str, Any] = {
                "publishedResults": len(published),
                "averagePercentage": round(sum(percentages) / len(percentages))
                if percentages
                else 0,
                "bestGrade": self._best_grade(grades),
            }
            return StudentDetail(
                **self._public_student(student).model_dump(),
                examinations=exams,
                result_summary=summary,
            )
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to get student %s", student_id)
            raise InternalError(f"Failed to get student {student_id}.") from exc

    def create_student(self, user: User, payload: CreateStudentRequest) -> Student:
        """Create a student and login account.

        Use: Backs the admin student-create endpoint.
        Input: admin user and create payload.
        Return: Created Student.
        """

        try:
            self._require_admin(user)
            self._ensure_email_available(payload.email)
            staff_name = self._resolve_staff_name(payload.assigned_staff_id)
            now = self._now()
            student = Student(
                id=self._next_student_id(),
                name=payload.name.strip(),
                email=payload.email.strip().lower(),
                department=payload.department.strip(),
                grade_level=payload.grade_level.strip(),
                assigned_staff_id=payload.assigned_staff_id,
                assigned_staff_name=staff_name,
                status=payload.status,
                created_at=now,
                updated_at=now,
            )
            saved = self._students.save(student)
            self._users.save(
                UserRecord(
                    id=saved.id,
                    name=saved.name,
                    email=saved.email,
                    role="student",
                    linked_id=saved.id,
                    password_hash=hash_password("student123"),
                    status=saved.status,
                )
            )
            return self._public_student(saved)
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to create student")
            raise InternalError("Failed to create student.") from exc

    def update_student(
        self, user: User, student_id: str, payload: UpdateStudentRequest
    ) -> Student:
        """Update a student and linked account.

        Use: Backs the admin student-edit endpoint.
        Input: admin user, student_id and update payload.
        Return: Updated Student.
        """

        try:
            self._require_admin(user)
            student = self._get_or_raise(student_id)
            updates = payload.model_dump(exclude_unset=True)
            if "email" in updates and updates["email"]:
                self._ensure_email_available(str(updates["email"]), student.id)
                updates["email"] = str(updates["email"]).strip().lower()
            if "assigned_staff_id" in updates:
                updates["assigned_staff_name"] = self._resolve_staff_name(
                    updates["assigned_staff_id"]
                )
            updates["updated_at"] = self._now()
            updated = student.model_copy(update=updates)
            saved = self._students.save(updated)
            account = self._users.get(saved.id)
            if account is not None:
                self._users.save(
                    account.model_copy(
                        update={
                            "name": saved.name,
                            "email": saved.email,
                            "status": saved.status,
                        }
                    )
                )
            return self._public_student(saved)
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to update student %s", student_id)
            raise InternalError(f"Failed to update student {student_id}.") from exc

    def delete_student(self, user: User, student_id: str) -> None:
        """Delete a student and cascade answer sheets.

        Use: Backs the admin student-delete endpoint.
        Input: admin user and student_id.
        Return: None.
        """

        try:
            self._require_admin(user)
            self._get_or_raise(student_id)
            for sheet in self._answer_sheets.list_by_student(student_id):
                self._answer_sheets.delete(sheet.id)
            self._students.delete(student_id)
            account = self._users.get(student_id)
            if account is not None:
                self._users.save(account.model_copy(update={"status": AccountStatus.INACTIVE}))
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to delete student %s", student_id)
            raise InternalError(f"Failed to delete student {student_id}.") from exc

    def assign_staff(
        self, user: User, student_id: str, assigned_staff_id: str | None
    ) -> Student:
        """Assign or unassign a staff member to a student.

        Use: Backs the admin staff-assignment endpoint.
        Input: admin user, student_id and staff id or None.
        Return: Updated Student.
        """

        try:
            self._require_admin(user)
            student = self._get_or_raise(student_id)
            staff_name = self._resolve_staff_name(assigned_staff_id)
            updated = student.model_copy(
                update={
                    "assigned_staff_id": assigned_staff_id,
                    "assigned_staff_name": staff_name,
                    "updated_at": self._now(),
                }
            )
            return self._public_student(self._students.save(updated))
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to assign staff for student %s", student_id)
            raise InternalError(
                f"Failed to assign staff for student {student_id}."
            ) from exc

    def _public_student(self, student: Student) -> Student:
        """Resolve the assigned staff name for a student.

        Use: Keeps responses consistent after staff edits.
        Input: student (Student).
        Return: Student.
        """

        try:
            if not student.assigned_staff_id:
                return student.model_copy(
                    update={"assigned_staff_name": None}
                )
            member = self._staff.get(student.assigned_staff_id)
            if member is None:
                return student.model_copy(update={"assigned_staff_name": None})
            return student.model_copy(update={"assigned_staff_name": member.name})
        except Exception as exc:
            logger.exception("Failed to resolve staff name")
            raise InternalError("Failed to resolve staff name.") from exc

    def _resolve_staff_name(self, staff_id: str | None) -> str | None:
        """Validate a staff id and return its name.

        Use: Ensures assignments reference real staff.
        Input: staff_id or None.
        Return: Staff name or None.
        """

        try:
            if not staff_id:
                return None
            member = self._staff.get(staff_id)
            if member is None:
                raise NotFoundError(f"Staff member '{staff_id}' was not found.")
            return member.name
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to resolve staff for assignment")
            raise InternalError("Failed to resolve staff for assignment.") from exc

    def _get_or_raise(self, student_id: str) -> Student:
        """Load a student or raise 404.

        Use: Reusable not-found handling.
        Input: student_id (str).
        Return: Student.
        """

        try:
            student = self._students.get(student_id)
            if student is None:
                raise NotFoundError(f"Student '{student_id}' was not found.")
            return student
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to load student %s", student_id)
            raise InternalError(f"Failed to load student {student_id}.") from exc

    def _ensure_email_available(self, email: str, current_id: str | None = None) -> None:
        """Reject duplicate student/user emails.

        Use: Enforces the unique-email business rule.
        Input: email and optional current student id.
        Return: None.
        """

        try:
            normalised = email.strip().casefold()
            for student in self._students.list_all():
                if student.id != current_id and student.email.casefold() == normalised:
                    raise ConflictError("CONFLICT", "This email is already in use.")
            for account in self._users.list_all():
                if account.id != current_id and account.email.casefold() == normalised:
                    raise ConflictError("CONFLICT", "This email is already in use.")
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to check student email uniqueness")
            raise InternalError("Failed to check email uniqueness.") from exc

    def _next_student_id(self) -> str:
        """Generate the next student id.

        Use: Keeps seeded numeric ids readable.
        Input: None.
        Return: student id string.
        """

        try:
            numbers = [
                int(student.id.split("-")[-1])
                for student in self._students.list_all()
                if student.id.startswith("STU-") and student.id.split("-")[-1].isdigit()
            ]
            return f"STU-{max(numbers + [1000]) + 1}"
        except Exception as exc:
            logger.exception("Failed to generate student id")
            raise InternalError("Failed to generate student id.") from exc

    def _require_admin(self, user: User) -> None:
        """Require the admin role.

        Use: Guards student mutations.
        Input: user (User).
        Return: None.
        """

        try:
            if user.role != "admin":
                raise ForbiddenError("Administrator access is required.")
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to check admin role")
            raise InternalError("Failed to check permissions.") from exc

    def _require_admin_or_staff(self, user: User) -> None:
        """Require an admin or staff role.

        Use: Guards directory reads.
        Input: user (User).
        Return: None.
        """

        try:
            if user.role not in {"admin", "staff"}:
                raise ForbiddenError("Administrator or staff access is required.")
        except AppError:
            raise
        except Exception as exc:
            logger.exception("Failed to check directory role")
            raise InternalError("Failed to check permissions.") from exc

    def _best_grade(self, grades: list[str]) -> str | None:
        """Pick the highest letter grade.

        Use: Builds the student result summary.
        Input: list of grade letters.
        Return: grade letter or None.
        """

        try:
            order = ["A+", "A", "B", "C", "D", "F"]
            for grade in order:
                if grade in grades:
                    return grade
            return None
        except Exception as exc:
            logger.exception("Failed to pick best grade")
            raise InternalError("Failed to pick best grade.") from exc

    def _now(self) -> datetime:
        """Return the current UTC timestamp.

        Use: Centralises time access.
        Input: None.
        Return: timezone-aware datetime.
        """

        try:
            return self._clock()
        except Exception as exc:
            logger.exception("Failed to read student clock")
            raise InternalError("Failed to read student clock.") from exc
