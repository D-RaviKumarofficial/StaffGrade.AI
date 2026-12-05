"""Deterministic seed data for the in-memory StaffGrade.AI backend."""

from datetime import date, datetime, timezone
from logging import getLogger

from app.models.entities import (
    AnswerSheetRecord,
    Examination,
    ExtractedPII,
    FileMeta,
    Grade,
    QuestionEvaluation,
    QuestionKey,
    StaffMember,
    Student,
    StudentPII,
    UserRecord,
)
from app.models.enums import AccountStatus, ExamStatus, PaperStatus
from app.security import hash_password

logger = getLogger(__name__)

DEPARTMENTS = [
    "Computer Science",
    "Electrical Engineering",
    "Mechanical Engineering",
    "Business Administration",
    "Mathematics",
]

CLASS_LEVELS = [
    "Grade 1",
    "Grade 2",
    "Grade 3",
    "Grade 4",
    "Grade 5",
    "Grade 6",
    "Grade 7",
    "Grade 8",
    "Grade 9",
    "Grade 10",
    "Grade 11",
    "Grade 12",
    "Undergraduate",
    "Postgraduate",
]


def _file_meta(
    file_name: str,
    exam_id: str,
    document_type: str,
    size_bytes: int = 482_133,
) -> FileMeta:
    """Build assessment-document metadata.

    Use: Seeds question-paper, answer-key and rubric references.
    Input: file name, exam id, document type and size.
    Return: FileMeta.
    """

    try:
        return FileMeta(
            file_name=file_name,
            file_url=f"https://cdn.staffgrade.ai/exams/{exam_id}/{document_type}.pdf",
            mime_type="application/pdf",
            size_bytes=size_bytes,
            uploaded_at=datetime(2026, 1, 4, 9, 0, tzinfo=timezone.utc),
        )
    except Exception as exc:
        logger.exception("Failed to build file metadata")
        raise RuntimeError("Failed to build file metadata") from exc


def _roster() -> list[StudentPII]:
    """Build the shared student roster.

    Use: Supplies PII records for validation demos.
    Input: None.
    Return: list[StudentPII].
    """

    try:
        return [
            StudentPII(
                student_id="STU-1001",
                name="Ahmed Al Mansoori",
                register_number="REG-2026-0101",
                department="Computer Science",
                grade_level="Grade 10",
            ),
            StudentPII(
                student_id="STU-1002",
                name="Fatima Noor",
                register_number="REG-2026-0102",
                department="Computer Science",
                grade_level="Grade 11",
            ),
            StudentPII(
                student_id="STU-1003",
                name="Rohan Mehta",
                register_number="REG-2026-0103",
                department="Computer Science",
                grade_level="Grade 12",
            ),
            StudentPII(
                student_id="STU-1004",
                name="Sara Al Hashimi",
                register_number="REG-2026-0104",
                department="Computer Science",
                grade_level="Undergraduate",
            ),
        ]
    except Exception as exc:
        logger.exception("Failed to build seed roster")
        raise RuntimeError("Failed to build seed roster") from exc


def _questions_exm_3001() -> list[QuestionKey]:
    """Build the EXM-3001 answer key.

    Use: Gives the evaluator the midterm rubric.
    Input: None.
    Return: list[QuestionKey] totalling 40 marks.
    """

    try:
        return [
            QuestionKey(
                id=1,
                question="Explain the difference between a process and a thread.",
                expected_answer=(
                    "A process is an executing program with its own memory/address "
                    "space; a thread is a unit of execution that shares the process "
                    "memory."
                ),
                max_marks=10,
                keywords=["process", "thread", "memory", "execution"],
            ),
            QuestionKey(
                id=2,
                question="Describe virtual memory and how paging works.",
                expected_answer=(
                    "Virtual memory gives each process an isolated address space; "
                    "paging maps virtual pages to physical memory frames using a page "
                    "table."
                ),
                max_marks=15,
                keywords=["virtual memory", "paging", "page table", "physical memory"],
            ),
            QuestionKey(
                id=3,
                question="What is a deadlock? List the four necessary conditions.",
                expected_answer=(
                    "Deadlock is a permanent wait. Conditions: mutual exclusion, hold "
                    "and wait, no preemption, and circular wait."
                ),
                max_marks=15,
                keywords=[
                    "deadlock",
                    "mutual exclusion",
                    "hold and wait",
                    "no preemption",
                    "circular wait",
                ],
            ),
        ]
    except Exception as exc:
        logger.exception("Failed to build EXM-3001 answer key")
        raise RuntimeError("Failed to build EXM-3001 answer key") from exc


def _questions_exm_3002() -> list[QuestionKey]:
    """Build the EXM-3002 answer key.

    Use: Provides a second exam for the conflict demo.
    Input: None.
    Return: list[QuestionKey] totalling 20 marks.
    """

    try:
        return [
            QuestionKey(
                id=1,
                question="Differentiate kernel space and user space.",
                expected_answer=(
                    "Kernel space runs privileged OS code; user space runs application "
                    "code with restricted privileges."
                ),
                max_marks=10,
                keywords=["kernel", "user space", "privileged"],
            ),
            QuestionKey(
                id=2,
                question="Explain round-robin CPU scheduling.",
                expected_answer=(
                    "Round robin is preemptive scheduling that gives each process a "
                    "fixed time quantum in a circular order."
                ),
                max_marks=10,
                keywords=["scheduling", "round robin", "time quantum"],
            ),
        ]
    except Exception as exc:
        logger.exception("Failed to build EXM-3002 answer key")
        raise RuntimeError("Failed to build EXM-3002 answer key") from exc


def _generic_questions(prefix: str, max_marks: int) -> list[QuestionKey]:
    """Build generic questions scaled to an examination's marks.

    Use: Lets newly created or seeded exams run through the AI workflow.
    Input: question prefix and total maximum marks.
    Return: list[QuestionKey] totalling max_marks.
    """

    try:
        first = max_marks // 3
        second = max_marks // 3
        third = max_marks - first - second
        return [
            QuestionKey(
                id=1,
                question=f"{prefix}: explain the core concept in your own words.",
                expected_answer="A clear, accurate explanation of the core concept.",
                max_marks=first,
                keywords=["concept", "explain", "accurate"],
            ),
            QuestionKey(
                id=2,
                question=f"{prefix}: compare two related approaches with examples.",
                expected_answer="A comparison covering differences and examples.",
                max_marks=second,
                keywords=["compare", "difference", "example"],
            ),
            QuestionKey(
                id=3,
                question=f"{prefix}: describe one real-world application.",
                expected_answer="A relevant application with justification.",
                max_marks=third,
                keywords=["application", "real-world", "justification"],
            ),
        ]
    except Exception as exc:
        logger.exception("Failed to build generic questions")
        raise RuntimeError("Failed to build generic questions") from exc


def build_staff_members() -> list[StaffMember]:
    """Create the seeded staff directory.

    Use: Populates staff lists, assignments and ownership checks.
    Input: None.
    Return: list[StaffMember].
    """

    try:
        created = datetime(2026, 1, 2, 8, 0, tzinfo=timezone.utc)
        return [
            StaffMember(
                id="STF-2001",
                name="Dr. Sarah Khan",
                email="sarah.khan@staffgrade.ai",
                department="Computer Science",
                designation="Associate Professor",
                status=AccountStatus.ACTIVE,
                created_at=created,
                updated_at=created,
            ),
            StaffMember(
                id="STF-2002",
                name="Mr. Rashid Al Marri",
                email="rashid.almarri@staffgrade.ai",
                department="Electrical Engineering",
                designation="Senior Lecturer",
                status=AccountStatus.ACTIVE,
                created_at=created,
                updated_at=created,
            ),
            StaffMember(
                id="STF-2003",
                name="Ms. Aisha Rahman",
                email="aisha.rahman@staffgrade.ai",
                department="Business Administration",
                designation="Lecturer",
                status=AccountStatus.ACTIVE,
                created_at=created,
                updated_at=created,
            ),
            StaffMember(
                id="STF-2004",
                name="Dr. Vikram Nair",
                email="vikram.nair@staffgrade.ai",
                department="Mathematics",
                designation="Professor",
                status=AccountStatus.ACTIVE,
                created_at=created,
                updated_at=created,
            ),
            StaffMember(
                id="STF-2005",
                name="Mr. Omar Haddad",
                email="omar.haddad@staffgrade.ai",
                department="Mechanical Engineering",
                designation="Lecturer",
                status=AccountStatus.ON_LEAVE,
                created_at=created,
                updated_at=created,
            ),
            StaffMember(
                id="STF-2006",
                name="Ms. Layla Saeed",
                email="layla.saeed@staffgrade.ai",
                department="Computer Science",
                designation="Lecturer",
                status=AccountStatus.ACTIVE,
                created_at=created,
                updated_at=created,
            ),
        ]
    except Exception as exc:
        logger.exception("Failed to build seed staff")
        raise RuntimeError("Failed to build seed staff") from exc


def build_students(staff: list[StaffMember]) -> list[Student]:
    """Create the seeded student directory.

    Use: Populates student lists, rosters and dashboards.
    Input: staff (list[StaffMember]) for assignment names.
    Return: list[Student].
    """

    try:
        staff_names = {member.id: member.name for member in staff}
        rows = [
            ("Ahmed Al Mansoori", "Computer Science", "STF-2001"),
            ("Fatima Noor", "Computer Science", "STF-2001"),
            ("Rohan Mehta", "Computer Science", "STF-2006"),
            ("Sara Al Hashimi", "Computer Science", "STF-2006"),
            ("Yousef Karim", "Electrical Engineering", "STF-2002"),
            ("Priya Sharma", "Electrical Engineering", "STF-2002"),
            ("Khalid Bin Zayed", "Electrical Engineering", "STF-2002"),
            ("Meera Krishnan", "Electrical Engineering", "STF-2002"),
            ("Lina Farouk", "Business Administration", "STF-2003"),
            ("Daniel Okafor", "Business Administration", "STF-2003"),
            ("Huda Al Suwaidi", "Business Administration", "STF-2003"),
            ("Arjun Patel", "Business Administration", "STF-2003"),
            ("Noura Al Ali", "Mathematics", "STF-2004"),
            ("Tariq Hassan", "Mathematics", "STF-2004"),
            ("Emily Chen", "Mathematics", "STF-2004"),
            ("Zainab Idris", "Mathematics", "STF-2004"),
            ("Faisal Al Nuaimi", "Mechanical Engineering", "STF-2005"),
            ("Ananya Rao", "Mechanical Engineering", "STF-2005"),
            ("Mohammed Saeed", "Mechanical Engineering", "STF-2005"),
            ("Ayesha Siddiqui", "Mechanical Engineering", "STF-2005"),
            ("Lucas Fernandes", "Computer Science", "STF-2001"),
            ("Salma Al Marzooqi", "Electrical Engineering", "STF-2002"),
            ("Aditya Verma", "Business Administration", "STF-2003"),
            ("Reem Al Kaabi", "Computer Science", "STF-2006"),
        ]
        levels = ["Grade 10", "Grade 11", "Grade 12", "Undergraduate"]
        created = datetime(2026, 1, 3, 8, 0, tzinfo=timezone.utc)
        students: list[Student] = []
        for index, (name, department, staff_id) in enumerate(rows):
            email = (
                name.lower()
                .replace(" ", ".")
                .replace("'", "")
                + "@student.staffgrade.ai"
            )
            status = AccountStatus.INACTIVE if index == 18 else AccountStatus.ACTIVE
            students.append(
                Student(
                    id=f"STU-{1001 + index}",
                    name=name,
                    email=email,
                    department=department,
                    grade_level=levels[index % len(levels)],
                    assigned_staff_id=staff_id,
                    assigned_staff_name=staff_names.get(staff_id),
                    status=status,
                    created_at=created,
                    updated_at=created,
                )
            )
        return students
    except Exception as exc:
        logger.exception("Failed to build seed students")
        raise RuntimeError("Failed to build seed students") from exc


def build_users(
    staff: list[StaffMember],
    students: list[Student],
) -> list[UserRecord]:
    """Create login accounts for seeded users.

    Use: Enables admin, staff and student sign-in.
    Input: staff and students.
    Return: list[UserRecord].
    """

    try:
        users = [
            UserRecord(
                id="USR-9001",
                name="Amina Al Farsi",
                email="admin@staffgrade.ai",
                role="admin",
                linked_id=None,
                avatar_color="bg-amber-100 text-amber-700",
                password_hash=hash_password("admin123"),
                status=AccountStatus.ACTIVE,
            )
        ]
        for member in staff:
            users.append(
                UserRecord(
                    id=member.id,
                    name=member.name,
                    email=member.email,
                    role="staff",
                    linked_id=member.id,
                    avatar_color="bg-primary-100 text-primary-700",
                    password_hash=hash_password("staff123"),
                    status=member.status,
                )
            )
        for student in students:
            users.append(
                UserRecord(
                    id=student.id,
                    name=student.name,
                    email=student.email,
                    role="student",
                    linked_id=student.id,
                    avatar_color="bg-mint-100 text-mint-700",
                    password_hash=hash_password("student123"),
                    status=student.status,
                )
            )
        return users
    except Exception as exc:
        logger.exception("Failed to build seed users")
        raise RuntimeError("Failed to build seed users") from exc


def build_examinations(staff: list[StaffMember] | None = None) -> list[Examination]:
    """Create seed examinations.

    Use: Wires answer keys, rosters and metadata.
    Input: optional staff for owner names.
    Return: list[Examination].
    """

    try:
        staff_names = {member.id: member.name for member in (staff or [])}
        created = datetime(2026, 1, 5, 9, 0, tzinfo=timezone.utc)
        return [
            Examination(
                id="EXM-3001",
                name="Data Structures & Algorithms — Midterm",
                subject="Data Structures",
                department="Computer Science",
                grade_level="Grade 10",
                exam_date=date(2026, 1, 18),
                max_marks=40,
                staff_id="STF-2001",
                staff_name=staff_names.get("STF-2001", "Dr. Sarah Khan"),
                status=ExamStatus.IN_PROGRESS,
                question_paper=_file_meta(
                    "DSA_Midterm_QP_2026.pdf", "EXM-3001", "question-paper"
                ),
                answer_key=_file_meta(
                    "DSA_Midterm_AnswerKey.pdf", "EXM-3001", "answer-key"
                ),
                rubric=_file_meta("DSA_Midterm_Rubric.pdf", "EXM-3001", "rubric"),
                created_at=created,
                updated_at=created,
                questions=_questions_exm_3001(),
                roster=_roster(),
            ),
            Examination(
                id="EXM-3002",
                name="Operating Systems — Quiz 1",
                subject="Operating Systems",
                department="Computer Science",
                grade_level="Grade 10",
                exam_date=date(2026, 2, 5),
                max_marks=20,
                staff_id="STF-2001",
                staff_name=staff_names.get("STF-2001", "Dr. Sarah Khan"),
                status=ExamStatus.COMPLETED,
                question_paper=_file_meta(
                    "OS_Quiz1_QP.pdf", "EXM-3002", "question-paper"
                ),
                answer_key=_file_meta(
                    "OS_Quiz1_AnswerKey.pdf", "EXM-3002", "answer-key"
                ),
                rubric=_file_meta("OS_Quiz1_Rubric.pdf", "EXM-3002", "rubric"),
                created_at=created,
                updated_at=created,
                questions=_questions_exm_3002(),
                roster=_roster(),
            ),
            Examination(
                id="EXM-3003",
                name="Circuit Analysis — Final",
                subject="Circuit Analysis",
                department="Electrical Engineering",
                grade_level="Grade 12",
                exam_date=date(2026, 2, 14),
                max_marks=100,
                staff_id="STF-2002",
                staff_name=staff_names.get("STF-2002", "Mr. Rashid Al Marri"),
                status=ExamStatus.IN_PROGRESS,
                question_paper=_file_meta(
                    "Circuit_Final_QP.pdf", "EXM-3003", "question-paper"
                ),
                answer_key=_file_meta(
                    "Circuit_Final_AnswerKey.pdf", "EXM-3003", "answer-key"
                ),
                rubric=_file_meta(
                    "Circuit_Final_Rubric.pdf", "EXM-3003", "rubric"
                ),
                created_at=created,
                updated_at=created,
                questions=_generic_questions("Circuit analysis", 100),
            ),
            Examination(
                id="EXM-3004",
                name="Principles of Marketing — Quiz",
                subject="Marketing",
                department="Business Administration",
                grade_level="Grade 12",
                exam_date=date(2026, 1, 25),
                max_marks=30,
                staff_id="STF-2003",
                staff_name=staff_names.get("STF-2003", "Ms. Aisha Rahman"),
                status=ExamStatus.COMPLETED,
                question_paper=_file_meta(
                    "Marketing_Quiz_QP.pdf", "EXM-3004", "question-paper"
                ),
                answer_key=_file_meta(
                    "Marketing_Quiz_AnswerKey.pdf", "EXM-3004", "answer-key"
                ),
                rubric=_file_meta(
                    "Marketing_Quiz_Rubric.pdf", "EXM-3004", "rubric"
                ),
                created_at=created,
                updated_at=created,
                questions=_generic_questions("Marketing", 30),
            ),
            Examination(
                id="EXM-3005",
                name="Linear Algebra — Midterm",
                subject="Linear Algebra",
                department="Mathematics",
                grade_level="Grade 11",
                exam_date=date(2026, 2, 20),
                max_marks=100,
                staff_id="STF-2004",
                staff_name=staff_names.get("STF-2004", "Dr. Vikram Nair"),
                status=ExamStatus.DRAFT,
                created_at=created,
                updated_at=created,
                questions=_generic_questions("Linear algebra", 100),
            ),
            Examination(
                id="EXM-3006",
                name="Thermodynamics — End Semester",
                subject="Thermodynamics",
                department="Mechanical Engineering",
                grade_level="Undergraduate",
                exam_date=date(2026, 1, 30),
                max_marks=100,
                staff_id="STF-2005",
                staff_name=staff_names.get("STF-2005", "Mr. Omar Haddad"),
                status=ExamStatus.COMPLETED,
                question_paper=_file_meta(
                    "Thermo_EndSem_QP.pdf", "EXM-3006", "question-paper"
                ),
                answer_key=_file_meta(
                    "Thermo_EndSem_AnswerKey.pdf", "EXM-3006", "answer-key"
                ),
                rubric=_file_meta(
                    "Thermo_EndSem_Rubric.pdf", "EXM-3006", "rubric"
                ),
                created_at=created,
                updated_at=created,
                questions=_generic_questions("Thermodynamics", 100),
            ),
            Examination(
                id="EXM-3007",
                name="Operating Systems — Practical",
                subject="Operating Systems",
                department="Computer Science",
                grade_level="Undergraduate",
                exam_date=date(2026, 2, 24),
                max_marks=50,
                staff_id="STF-2001",
                staff_name=staff_names.get("STF-2001", "Dr. Sarah Khan"),
                status=ExamStatus.IN_PROGRESS,
                question_paper=_file_meta(
                    "OS_Practical_QP.pdf", "EXM-3007", "question-paper"
                ),
                answer_key=_file_meta(
                    "OS_Practical_AnswerKey.pdf", "EXM-3007", "answer-key"
                ),
                rubric=_file_meta(
                    "OS_Practical_Rubric.pdf", "EXM-3007", "rubric"
                ),
                created_at=created,
                updated_at=created,
                questions=_generic_questions("Operating systems practical", 50),
            ),
        ]
    except Exception as exc:
        logger.exception("Failed to build seed examinations")
        raise RuntimeError("Failed to build seed examinations") from exc


def _published_questions() -> list[QuestionEvaluation]:
    """Build evaluated questions for the published demo sheet.

    Use: Makes SHT-5005 a realistic already-published result.
    Input: None.
    Return: list[QuestionEvaluation].
    """

    try:
        return [
            QuestionEvaluation(
                id=1,
                question="Differentiate kernel space and user space.",
                student_answer=(
                    "Kernel space is privileged OS code; user space is restricted "
                    "application code."
                ),
                expected_answer=(
                    "Kernel space runs privileged OS code; user space runs application "
                    "code with restricted privileges."
                ),
                ai_feedback="Matched the required separation of privileged and user code.",
                max_marks=10,
                awarded_marks=8,
            ),
            QuestionEvaluation(
                id=2,
                question="Explain round-robin CPU scheduling.",
                student_answer=(
                    "Each process gets a fixed time quantum and runs in a circular "
                    "order."
                ),
                expected_answer=(
                    "Round robin is preemptive scheduling that gives each process a "
                    "fixed time quantum in a circular order."
                ),
                ai_feedback="Correctly described the time quantum and rotation.",
                max_marks=10,
                awarded_marks=7,
            ),
        ]
    except Exception as exc:
        logger.exception("Failed to build published demo questions")
        raise RuntimeError("Failed to build published demo questions") from exc


def build_answer_sheets(examinations: list[Examination]) -> list[AnswerSheetRecord]:
    """Create seed answer sheets.

    Use: Seeds clean, escalated and published sheets for endpoint demos.
    Input: examinations (list[Examination]).
    Return: list[AnswerSheetRecord].
    """

    try:
        exams = {exam.id: exam for exam in examinations}
        midterm = exams["EXM-3001"]
        quiz = exams["EXM-3002"]
        uploaded_at = datetime(2026, 2, 12, 9, 30, tzinfo=timezone.utc)
        reviewed_at = datetime(2026, 2, 18, 14, 10, tzinfo=timezone.utc)
        published_at = datetime(2026, 2, 20, 11, 0, tzinfo=timezone.utc)

        return [
            AnswerSheetRecord(
                id="SHT-5001",
                exam_id=midterm.id,
                exam_name=midterm.name,
                subject=midterm.subject,
                student_id="STU-1001",
                student_name="Ahmed Al Mansoori",
                register_number="REG-2026-0101",
                file_name="Ahmed_Al_Mansoori_DSA.pdf",
                status=PaperStatus.UPLOADED,
                max_marks=midterm.max_marks,
                uploaded_at=uploaded_at,
                extracted_pii=ExtractedPII(
                    name="Ahmed Al Mansoori",
                    register_number="REG-2026-0101",
                    department="Computer Science",
                    grade_level="Grade 10",
                ),
                answers={
                    1: (
                        "A process is a running program with its own memory and address "
                        "space. A thread is a unit of execution inside a process that "
                        "shares the process memory, so creating threads is faster."
                    ),
                    2: (
                        "Virtual memory gives each process an isolated address space. "
                        "The OS uses paging to map virtual pages to physical memory "
                        "frames and keeps a page table for translation."
                    ),
                    3: (
                        "A deadlock is a state where processes wait forever. The four "
                        "necessary conditions are mutual exclusion, hold and wait, no "
                        "preemption and circular wait."
                    ),
                },
            ),
            AnswerSheetRecord(
                id="SHT-5002",
                exam_id=midterm.id,
                exam_name=midterm.name,
                subject=midterm.subject,
                student_id="STU-1002",
                student_name="Fatima Noor",
                register_number="REG-2026-0102",
                file_name="Fatima_Noor_DSA.pdf",
                status=PaperStatus.UPLOADED,
                max_marks=midterm.max_marks,
                uploaded_at=uploaded_at,
                extracted_pii=ExtractedPII(
                    name="Fatima Noor",
                    register_number="REG-2026-0199",
                    department="Computer Science",
                    grade_level="Grade 11",
                ),
                answers={
                    1: "A process runs a program; a thread is part of it.",
                    2: (
                        "Virtual memory lets programs use more memory than installed. "
                        "Paging splits memory into pages."
                    ),
                    3: (
                        "Deadlock is a lock problem. Conditions include mutual "
                        "exclusion and circular wait."
                    ),
                },
            ),
            AnswerSheetRecord(
                id="SHT-5003",
                exam_id=midterm.id,
                exam_name=midterm.name,
                subject=midterm.subject,
                student_id="STU-1003",
                student_name="Rohan Mehta",
                register_number="REG-2026-0103",
                file_name="Rohan_Mehta_DSA.pdf",
                status=PaperStatus.VALIDATION_FAILED,
                max_marks=midterm.max_marks,
                uploaded_at=uploaded_at,
                validation_note=(
                    "Student PII department did not match the examination roster. "
                    "Escalated to staff for manual verification."
                ),
                escalated_to_staff=True,
                extracted_pii=ExtractedPII(
                    name="Rohan Mehta",
                    register_number="REG-2026-0103",
                    department="Information Systems",
                    grade_level="Grade 12",
                ),
                answers={
                    1: "Processes and threads are scheduling units.",
                    2: "Virtual memory uses paging.",
                    3: "Deadlock happens when waiting.",
                },
            ),
            AnswerSheetRecord(
                id="SHT-5004",
                exam_id=midterm.id,
                exam_name=midterm.name,
                subject=midterm.subject,
                student_id="STU-1004",
                student_name="Sara Al Hashimi",
                register_number="REG-2026-0104",
                file_name="Sara_Al_Hashimi_DSA.pdf",
                status=PaperStatus.VALIDATION_FAILED,
                max_marks=midterm.max_marks,
                uploaded_at=uploaded_at,
                validation_note=(
                    "No student identity could be detected on the answer sheet. "
                    "Escalated to staff for manual verification."
                ),
                escalated_to_staff=True,
                extracted_pii=None,
                answers={
                    1: "A thread is lighter than a process.",
                    2: "Paging maps pages to frames.",
                    3: "Deadlock means circular waiting.",
                },
            ),
            AnswerSheetRecord(
                id="SHT-5005",
                exam_id=quiz.id,
                exam_name=quiz.name,
                subject=quiz.subject,
                student_id="STU-1001",
                student_name="Ahmed Al Mansoori",
                register_number="REG-2026-0101",
                file_name="Ahmed_Al_Mansoori_OS_Quiz1.pdf",
                status=PaperStatus.PUBLISHED,
                ai_marks=15,
                max_marks=quiz.max_marks,
                percentage=75,
                grade=Grade(grade="B", tone="primary"),
                questions=_published_questions(),
                staff_comment=(
                    "Reviewed and verified by staff. AI marks are consistent with the "
                    "rubric."
                ),
                validation_note="Student details and all pages verified.",
                uploaded_at=uploaded_at,
                reviewed_at=reviewed_at,
                published_at=published_at,
                extracted_pii=ExtractedPII(
                    name="Ahmed Al Mansoori",
                    register_number="REG-2026-0101",
                    department="Computer Science",
                    grade_level="Grade 10",
                ),
                answers={
                    1: "Kernel is privileged, user space is restricted.",
                    2: "Each process gets a time quantum in a circle.",
                },
            ),
        ]
    except Exception as exc:
        logger.exception("Failed to build seed answer sheets")
        raise RuntimeError("Failed to build seed answer sheets") from exc
