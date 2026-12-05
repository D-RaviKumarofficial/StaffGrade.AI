import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import type {
  AnswerSheet,
  AppData,
  Examination,
  Role,
  Staff,
  Student,
  Toast,
  User
} from "../types";
import {
  createEvaluation,
  dataSeed,
  mockAccounts,
  type MockAccount
} from "../data/mock";
import { avatarTone, uid } from "../lib/utils";

const DATA_KEY = "staffgrade.data.v1";
const AUTH_KEY = "staffgrade.auth.v1";

interface LoginResult {
  ok: boolean;
  error?: string;
  role?: Role;
}

interface AppContextValue {
  data: AppData;
  currentUser: User | null;
  accounts: MockAccount[];
  toasts: Toast[];
  login: (email: string, password: string, role: Role) => LoginResult;
  logout: () => void;
  pushToast: (toast: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
  addStudent: (input: Omit<Student, "id">) => Student;
  updateStudent: (id: string, patch: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  addStaff: (input: Omit<Staff, "id">) => Staff;
  updateStaff: (id: string, patch: Partial<Staff>) => void;
  deleteStaff: (id: string) => void;
  addExam: (input: Omit<Examination, "id" | "createdAt">) => Examination;
  updateExam: (id: string, patch: Partial<Examination>) => void;
  deleteExam: (id: string) => void;
  uploadSheets: (
    examId: string,
    files: { name: string; studentId: string }[]
  ) => string[];
  simulateEvaluation: (sheetId: string) => void;
  updateSheetMarks: (
    sheetId: string,
    questions: AnswerSheet["questions"],
    staffComment: string
  ) => void;
  approveSheet: (sheetId: string) => void;
  publishSheet: (sheetId: string) => void;
  publishMany: (sheetIds: string[]) => void;
  resetData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) return dataSeed;
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed.students || !parsed.staff || !parsed.examinations || !parsed.answerSheets) {
      return dataSeed;
    }
    return parsed;
  } catch {
    return dataSeed;
  }
}

function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function buildUser(account: MockAccount): User {
  return {
    id: account.linkedId ?? `admin-1`,
    name: account.name,
    email: account.email,
    role: account.role,
    linkedId: account.linkedId,
    avatarColor: avatarTone(account.name)
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData);
  const [currentUser, setCurrentUser] = useState<User | null>(loadUser);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(AUTH_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(AUTH_KEY);
    }
  }, [currentUser]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = uid("toast");
      setToasts((prev) => [...prev, { ...toast, id }]);
      const timer = window.setTimeout(() => dismissToast(id), 4200);
      timers.current.push(timer);
    },
    [dismissToast]
  );

  const login = useCallback(
    (email: string, password: string, role: Role): LoginResult => {
      const account = mockAccounts.find(
        (a) => a.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (!account) {
        return { ok: false, error: "No account found for this email address." };
      }
      if (account.password !== password) {
        return { ok: false, error: "Incorrect password. Please try again." };
      }
      if (account.role !== role) {
        return {
          ok: false,
          error: `This account is registered as ${account.role}. Switch the role and retry.`
        };
      }
      const user = buildUser(account);
      setCurrentUser(user);
      return { ok: true, role: account.role };
    },
    []
  );

  const logout = useCallback(() => setCurrentUser(null), []);

  const addStudent = useCallback<AppContextValue["addStudent"]>((input) => {
    const student: Student = { ...input, id: uid("STU") };
    setData((prev) => ({ ...prev, students: [student, ...prev.students] }));
    return student;
  }, []);

  const updateStudent = useCallback<AppContextValue["updateStudent"]>((id, patch) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s))
    }));
  }, []);

  const deleteStudent = useCallback<AppContextValue["deleteStudent"]>((id) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      answerSheets: prev.answerSheets.filter((s) => s.studentId !== id)
    }));
  }, []);

  const addStaff = useCallback<AppContextValue["addStaff"]>((input) => {
    const staff: Staff = { ...input, id: uid("STF") };
    setData((prev) => ({ ...prev, staff: [staff, ...prev.staff] }));
    return staff;
  }, []);

  const updateStaff = useCallback<AppContextValue["updateStaff"]>((id, patch) => {
    setData((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === id ? { ...s, ...patch } : s))
    }));
  }, []);

  const deleteStaff = useCallback<AppContextValue["deleteStaff"]>((id) => {
    setData((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
      students: prev.students.map((s) =>
        s.assignedStaffId === id ? { ...s, assignedStaffId: null } : s
      )
    }));
  }, []);

  const addExam = useCallback<AppContextValue["addExam"]>((input) => {
    const exam: Examination = {
      ...input,
      id: uid("EXM"),
      createdAt: new Date().toISOString().slice(0, 10)
    };
    setData((prev) => ({ ...prev, examinations: [exam, ...prev.examinations] }));
    return exam;
  }, []);

  const updateExam = useCallback<AppContextValue["updateExam"]>((id, patch) => {
    setData((prev) => ({
      ...prev,
      examinations: prev.examinations.map((e) => (e.id === id ? { ...e, ...patch } : e))
    }));
  }, []);

  const deleteExam = useCallback<AppContextValue["deleteExam"]>((id) => {
    setData((prev) => ({
      ...prev,
      examinations: prev.examinations.filter((e) => e.id !== id),
      answerSheets: prev.answerSheets.filter((s) => s.examId !== id)
    }));
  }, []);

  const uploadSheets = useCallback<AppContextValue["uploadSheets"]>(
    (examId, files) => {
      const exam = data.examinations.find((e) => e.id === examId);
      if (!exam) return [];
      const existing = new Set(
        data.answerSheets.filter((s) => s.examId === examId).map((s) => s.studentId)
      );
      const newSheets: AnswerSheet[] = [];
      files.forEach((file) => {
        const student = data.students.find((s) => s.id === file.studentId);
        if (!student || existing.has(student.id)) return;
        existing.add(student.id);
        newSheets.push({
          id: uid("SHT"),
          examId,
          studentId: student.id,
          studentName: student.name,
          registerNumber: `REG-2026-${String(1000 + data.answerSheets.length + newSheets.length + 1).slice(-3)}`,
          fileName: file.name,
          status: "Uploaded",
          aiMarks: 0,
          maxMarks: exam.maxMarks,
          percentage: 0,
          questions: [],
          staffComment: "",
          uploadedAt: new Date().toISOString(),
          reviewedAt: null,
          publishedAt: null,
          validationNote: ""
        });
      });
      if (!newSheets.length) return [];
      setData((prev) => ({ ...prev, answerSheets: [...newSheets, ...prev.answerSheets] }));
      return newSheets.map((s) => s.id);
    },
    [data]
  );

  const simulateEvaluation = useCallback<AppContextValue["simulateEvaluation"]>(
    (sheetId) => {
      setData((prev) => ({
        ...prev,
        answerSheets: prev.answerSheets.map((s) =>
          s.id === sheetId ? { ...s, status: "Validating", validationNote: "" } : s
        )
      }));

      const validating = window.setTimeout(() => {
        setData((prev) => {
          const sheet = prev.answerSheets.find((s) => s.id === sheetId);
          if (!sheet) return prev;
          const exam = prev.examinations.find((e) => e.id === sheet.examId);
          if (!exam) return prev;
          const failsValidation = Math.random() < 0.12;
          if (failsValidation) {
            return {
              ...prev,
              answerSheets: prev.answerSheets.map((s) =>
                s.id === sheetId
                  ? {
                      ...s,
                      status: "Validation Failed",
                      validationNote:
                        "Student PII (name, register number, department or class/grade) did not match the examination roster. Escalated to staff for manual verification."
                    }
                  : s
              )
            };
          }
          return {
            ...prev,
            answerSheets: prev.answerSheets.map((s) =>
              s.id === sheetId ? { ...s, status: "AI Evaluated" } : s
            )
          };
        });

        const evaluating = window.setTimeout(() => {
          setData((prev) => {
            const sheet = prev.answerSheets.find((s) => s.id === sheetId);
            if (!sheet || sheet.status !== "AI Evaluated") return prev;
            const exam = prev.examinations.find((e) => e.id === sheet.examId);
            if (!exam) return prev;
            const factor = 0.68 + Math.random() * 0.3;
            const result = createEvaluation(exam, factor);
            return {
              ...prev,
              answerSheets: prev.answerSheets.map((s) =>
                s.id === sheetId
                  ? {
                      ...s,
                      status: "Pending Staff Review",
                      questions: result.questions,
                      aiMarks: result.aiMarks,
                      maxMarks: result.maxMarks,
                      percentage: Math.round((result.aiMarks / result.maxMarks) * 100),
                      validationNote: "Student details and all pages verified."
                    }
                  : s
              )
            };
          });
        }, 1100);
        timers.current.push(evaluating);
      }, 1200);
      timers.current.push(validating);
    },
    []
  );

  const updateSheetMarks = useCallback<AppContextValue["updateSheetMarks"]>(
    (sheetId, questions, staffComment) => {
      setData((prev) => ({
        ...prev,
        answerSheets: prev.answerSheets.map((s) => {
          if (s.id !== sheetId) return s;
          const aiMarks = questions.reduce((sum, q) => sum + q.awardedMarks, 0);
          const maxMarks = questions.reduce((sum, q) => sum + q.maxMarks, 0);
          return {
            ...s,
            questions,
            aiMarks,
            maxMarks,
            percentage: maxMarks ? Math.round((aiMarks / maxMarks) * 100) : 0,
            staffComment,
            status: s.status === "Published" || s.status === "Approved" ? s.status : "Pending Staff Review"
          };
        })
      }));
    },
    []
  );

  const approveSheet = useCallback<AppContextValue["approveSheet"]>((sheetId) => {
    setData((prev) => ({
      ...prev,
      answerSheets: prev.answerSheets.map((s) =>
        s.id === sheetId
          ? { ...s, status: "Approved", reviewedAt: new Date().toISOString() }
          : s
      )
    }));
  }, []);

  const publishSheet = useCallback<AppContextValue["publishSheet"]>((sheetId) => {
    setData((prev) => ({
      ...prev,
      answerSheets: prev.answerSheets.map((s) =>
        s.id === sheetId
          ? {
              ...s,
              status: "Published",
              reviewedAt: s.reviewedAt ?? new Date().toISOString(),
              publishedAt: new Date().toISOString()
            }
          : s
      )
    }));
  }, []);

  const publishMany = useCallback<AppContextValue["publishMany"]>((sheetIds) => {
    const ids = new Set(sheetIds);
    setData((prev) => ({
      ...prev,
      answerSheets: prev.answerSheets.map((s) =>
        ids.has(s.id) && s.status === "Approved"
          ? { ...s, status: "Published", publishedAt: new Date().toISOString() }
          : s
      )
    }));
  }, []);

  const resetData = useCallback(() => {
    setData(dataSeed);
    pushToast({
      title: "Demo data reset",
      description: "All records were restored to the original mock dataset.",
      variant: "info"
    });
  }, [pushToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      currentUser,
      accounts: mockAccounts,
      toasts,
      login,
      logout,
      pushToast,
      dismissToast,
      addStudent,
      updateStudent,
      deleteStudent,
      addStaff,
      updateStaff,
      deleteStaff,
      addExam,
      updateExam,
      deleteExam,
      uploadSheets,
      simulateEvaluation,
      updateSheetMarks,
      approveSheet,
      publishSheet,
      publishMany,
      resetData
    }),
    [
      data,
      currentUser,
      toasts,
      login,
      logout,
      pushToast,
      dismissToast,
      addStudent,
      updateStudent,
      deleteStudent,
      addStaff,
      updateStaff,
      deleteStaff,
      addExam,
      updateExam,
      deleteExam,
      uploadSheets,
      simulateEvaluation,
      updateSheetMarks,
      approveSheet,
      publishSheet,
      publishMany,
      resetData
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
