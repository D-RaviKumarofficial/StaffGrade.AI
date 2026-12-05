export type Role = "admin" | "staff" | "student";

export type Status = "Active" | "Inactive" | "On Leave";

export interface Staff {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  status: Status;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  department: string;
  gradeLevel: string;
  assignedStaffId: string | null;
  status: Status;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarColor: string;
  linkedId?: string;
}

export type ExamStatus = "Draft" | "In Progress" | "Completed";

export interface Examination {
  id: string;
  name: string;
  subject: string;
  department: string;
  gradeLevel: string;
  examDate: string;
  maxMarks: number;
  staffId: string;
  questionPaper: string;
  answerKey: string;
  rubric: string;
  status: ExamStatus;
  createdAt: string;
}

export type PaperStatus =
  | "Uploaded"
  | "Validating"
  | "Validation Failed"
  | "AI Evaluated"
  | "Pending Staff Review"
  | "Approved"
  | "Published";

export interface QuestionEvaluation {
  id: number;
  question: string;
  studentAnswer: string;
  expectedAnswer: string;
  aiFeedback: string;
  maxMarks: number;
  awardedMarks: number;
}

export interface AnswerSheet {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  registerNumber: string;
  fileName: string;
  status: PaperStatus;
  aiMarks: number;
  maxMarks: number;
  percentage: number;
  questions: QuestionEvaluation[];
  staffComment: string;
  uploadedAt: string;
  reviewedAt: string | null;
  publishedAt: string | null;
  validationNote: string;
}

export interface AppData {
  staff: Staff[];
  students: Student[];
  examinations: Examination[];
  answerSheets: AnswerSheet[];
}

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "info";
}

export interface DepartmentStat {
  name: string;
  students: number;
}
