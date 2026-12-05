import type { AnswerSheet, AppData, Examination, Student } from "../types";

export interface StaffScope {
  students: Student[];
  examinations: Examination[];
  answerSheets: AnswerSheet[];
  examIds: Set<string>;
}

export function getStaffScope(data: AppData, staffId: string | undefined): StaffScope {
  const students = data.students.filter((s) => s.assignedStaffId === staffId);
  const examinations = data.examinations.filter((e) => e.staffId === staffId);
  const examIds = new Set(examinations.map((e) => e.id));
  const answerSheets = data.answerSheets.filter((s) => examIds.has(s.examId));
  return { students, examinations, answerSheets, examIds };
}
