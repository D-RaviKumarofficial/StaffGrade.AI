import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  UploadCloud,
  FileText,
  X,
  Sparkles,
  CheckCircle2,
  ScanLine,
  ShieldCheck,
  ClipboardList,
  Send,
  AlertTriangle,
  Plus,
  ArrowRight
} from "lucide-react";
import { useApp } from "../../store/AppContext";
import { getStaffScope } from "../../lib/scope";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  PageHeader,
  Select,
  StatusBadge
} from "../../components/ui/primitives";
import { cn, formatDateTime } from "../../lib/utils";

interface StagedFile {
  key: string;
  name: string;
  size: number;
  studentId: string;
}

const workflow = [
  { step: 1, title: "PII validation", detail: "Match student details to the roster", icon: ShieldCheck },
  { step: 2, title: "AI evaluation", detail: "Compare against key & rubric", icon: ScanLine },
  { step: 3, title: "Marks allocation", detail: "Question-wise marks & feedback", icon: ClipboardList },
  { step: 4, title: "Staff review", detail: "Inspect and adjust marks", icon: Sparkles },
  { step: 5, title: "Result approval", detail: "Approve and publish", icon: Send }
];

export default function StaffUpload() {
  const { data, currentUser, uploadSheets, simulateEvaluation, pushToast } = useApp();
  const scope = useMemo(() => getStaffScope(data, currentUser?.linkedId), [data, currentUser]);

  const [examId, setExamId] = useState(scope.examinations[0]?.id ?? "");
  const [files, setFiles] = useState<StagedFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const exam = scope.examinations.find((e) => e.id === examId);
  const examSheets = scope.answerSheets.filter((s) => s.examId === examId);

  const roster = useMemo(() => {
    if (!exam) return [];
    return data.students.filter(
      (s) => s.department === exam.department && s.status === "Active"
    );
  }, [data.students, exam]);

  const takenStudentIds = useMemo(
    () => new Set(examSheets.map((s) => s.studentId)),
    [examSheets]
  );

  const availableStudents = roster.filter((s) => !takenStudentIds.has(s.id));

  const nextUnassigned = (excluded: Set<string>) =>
    availableStudents.find((s) => !excluded.has(s.id))?.id ??
    roster.find((s) => !excluded.has(s.id))?.id ??
    "";

  const addFiles = (incoming: FileList | File[]) => {
    if (!exam) {
      pushToast({
        title: "Select an examination first",
        description: "Choose which examination these answer sheets belong to.",
        variant: "error"
      });
      return;
    }
    if (!availableStudents.length) {
      pushToast({
        title: "No unassigned students",
        description: "All students in this department already have an answer sheet for this exam.",
        variant: "error"
      });
      return;
    }
    const list = Array.from(incoming).filter((f) => f.name.toLowerCase().endsWith(".pdf"));
    if (!list.length) {
      pushToast({
        title: "PDF files only",
        description: "Please upload answer sheets as PDF documents.",
        variant: "error"
      });
      return;
    }
    setFiles((prev) => {
      const used = new Set(prev.map((f) => f.studentId));
      const next = [...prev];
      list.forEach((file) => {
        const key = `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 6)}`;
        const studentId = nextUnassigned(used);
        used.add(studentId);
        next.push({ key, name: file.name, size: file.size, studentId });
      });
      return next;
    });
  };

  const updateFileStudent = (key: string, studentId: string) => {
    setFiles((prev) => prev.map((f) => (f.key === key ? { ...f, studentId } : f)));
  };

  const removeFile = (key: string) => {
    setFiles((prev) => prev.filter((f) => f.key !== key));
  };

  const startUpload = () => {
    if (!exam) return;
    if (!files.length) {
      pushToast({ title: "No files staged", description: "Add PDF answer sheets to upload.", variant: "error" });
      return;
    }
    if (files.some((f) => !f.studentId)) {
      pushToast({ title: "Assign every file", description: "Each answer sheet must be linked to a student.", variant: "error" });
      return;
    }
    const created = uploadSheets(
      exam.id,
      files.map((f) => ({ name: f.name, studentId: f.studentId }))
    );
    setFiles([]);
    if (!created.length) return;
    created.forEach((sheetId) => simulateEvaluation(sheetId));
    pushToast({
      title: `${created.length} answer sheet${created.length === 1 ? "" : "s"} uploaded`,
      description: "AI agent is validating student PII, then scoring the papers for staff approval.",
      variant: "success"
    });
  };

  const runEvaluation = (sheetId: string) => {
    simulateEvaluation(sheetId);
    pushToast({
      title: "AI evaluation started",
      description: "Validating student details, then comparing answers to the key.",
      variant: "info"
    });
  };

  const runAll = () => {
    const pending = examSheets.filter((s) => s.status === "Uploaded" || s.status === "Validation Failed");
    if (!pending.length) {
      pushToast({ title: "Nothing to evaluate", description: "Upload new sheets first.", variant: "error" });
      return;
    }
    pending.forEach((s) => simulateEvaluation(s.id));
    pushToast({
      title: `Evaluating ${pending.length} papers`,
      description: "The AI engine is processing the batch. This takes a few seconds.",
      variant: "info"
    });
  };

  if (scope.examinations.length === 0) {
    return (
      <div className="space-y-5">
        <PageHeader title="Bulk answer sheet upload" description="Upload and associate student answer sheets in bulk." />
        <Card>
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="Create an examination first"
            description="Answer sheets must be linked to an examination before uploading."
            action={
              <Link to="/staff/examinations">
                <Button size="sm">
                  <Plus className="h-4 w-4" /> Create examination
                </Button>
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bulk answer sheet upload"
        description="Drag and drop PDF answer sheets and associate each with a student; the AI agent validates PII and evaluates automatically for staff approval."
        actions={
          <Link to="/staff/reviews">
            <Button variant="secondary">
              <ClipboardList className="h-4 w-4" /> Go to review
            </Button>
          </Link>
        }
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Associate with examination" htmlFor="upload-exam">
            <Select
              id="upload-exam"
              value={examId}
              onChange={(e) => {
                setExamId(e.target.value);
                setFiles([]);
              }}
            >
              {scope.examinations.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} — {e.gradeLevel}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2 pb-0.5 text-xs">
            <Badge tone="primary">{exam?.subject}</Badge>
            <Badge tone="slate">Max {exam?.maxMarks} marks</Badge>
            <Badge tone="mint">{examSheets.length} uploaded</Badge>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Upload answer sheets</h2>
              <p className="text-xs text-ink-muted">PDF files only · multiple files supported</p>
            </div>
            {files.length > 0 && <Badge tone="primary">{files.length} staged</Badge>}
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition",
              dragging
                ? "border-primary-400 bg-primary-50"
                : "border-slate-200 bg-slate-50/50 hover:border-primary-300 hover:bg-primary-50/40"
            )}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-600">
              <UploadCloud className="h-6 w-6" />
            </span>
            <p className="mt-3 text-sm font-semibold text-ink">
              Drag & drop answer sheets here
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              or <span className="font-semibold text-primary-600">browse files</span> from your device
            </p>
            <p className="mt-2 text-[11px] text-ink-muted">
              {availableStudents.length} of {roster.length} students available for this exam
            </p>
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {files.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                  Staged files · assign to students
                </p>
                <button
                  onClick={() => setFiles([])}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                >
                  Clear all
                </button>
              </div>
              {files.map((file) => (
                <div
                  key={file.key}
                  className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-white p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-500">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                      <p className="text-[11px] text-ink-muted">
                        {(file.size / 1024).toFixed(0)} KB · PDF
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={file.studentId}
                      onChange={(e) => updateFileStudent(file.key, e.target.value)}
                      className="h-9 w-full text-xs sm:w-56"
                    >
                      <option value="">Assign student…</option>
                      {roster
                        .filter(
                          (s) =>
                            s.id === file.studentId ||
                            (!takenStudentIds.has(s.id) &&
                              !files.some((f) => f.key !== file.key && f.studentId === s.id))
                        )
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} · {s.id}
                          </option>
                        ))}
                    </Select>
                    <button
                      onClick={() => removeFile(file.key)}
                      className="rounded-lg p-2 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Remove file"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-xl bg-primary-50/60 px-3 py-2.5">
                <p className="text-xs text-primary-800">
                  <span className="font-semibold">{files.length}</span> sheets ready to upload to{" "}
                  <span className="font-semibold">{exam?.subject}</span>
                </p>
                <Button size="sm" onClick={startUpload}>
                  <UploadCloud className="h-4 w-4" /> Upload {files.length}
                </Button>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-ink">AI evaluation workflow</h2>
          <p className="text-xs text-ink-muted">Each sheet moves through five stages</p>
          <div className="mt-4 space-y-0">
            {workflow.map((step, index) => (
              <div key={step.step} className="relative flex gap-3 pb-4 last:pb-0">
                {index < workflow.length - 1 && (
                  <span className="absolute left-[15px] top-8 h-full w-px bg-primary-100" />
                )}
                <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600 ring-4 ring-white">
                  <step.icon className="h-4 w-4" />
                </span>
                <div className="pt-0.5">
                  <p className="text-sm font-semibold text-ink">
                    <span className="mr-1 text-primary-600">{step.step}.</span>
                    {step.title}
                  </p>
                  <p className="text-[11px] text-ink-muted">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Uploaded answer sheets
            </h2>
            <p className="text-xs text-ink-muted">Student identification and validation status</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="slate">{examSheets.length} total</Badge>
            <Button size="sm" variant="secondary" onClick={runAll}>
              <Sparkles className="h-4 w-4" /> Run AI on pending
            </Button>
          </div>
        </div>

        {examSheets.length === 0 ? (
          <EmptyState
            icon={<UploadCloud className="h-6 w-6" />}
            title="No answer sheets yet"
            description="Upload a batch above to begin the AI evaluation workflow."
          />
        ) : (
          <div className="table-scroll">
            <table className="w-full min-w-[840px] text-sm">
              <thead>
                <tr className="bg-slate-50/60 text-left text-[11px] uppercase tracking-wide text-ink-muted">
                  <th className="px-5 py-3 font-semibold">File</th>
                  <th className="px-3 py-3 font-semibold">Student</th>
                  <th className="px-3 py-3 font-semibold">Register no.</th>
                  <th className="px-3 py-3 font-semibold">Validation</th>
                  <th className="px-3 py-3 font-semibold">Marks</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {examSheets.map((sheet) => {
                  const busy = sheet.status === "Validating";
                  const canRun = ["Uploaded", "Validation Failed"].includes(sheet.status);
                  return (
                    <tr key={sheet.id} className="transition hover:bg-shell/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-500">
                            <FileText className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate text-xs font-semibold text-ink">{sheet.fileName}</p>
                            <p className="text-[11px] text-ink-muted">{formatDateTime(sheet.uploadedAt)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-medium text-ink">{sheet.studentName}</td>
                      <td className="px-3 py-3 font-mono text-xs text-ink-soft">{sheet.registerNumber}</td>
                      <td className="px-3 py-3">
                        {sheet.status === "Validation Failed" ? (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
                            <AlertTriangle className="h-3.5 w-3.5" /> Failed
                          </span>
                        ) : sheet.questions.length > 0 || sheet.status === "Approved" || sheet.status === "Published" ? (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-mint-600">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                          </span>
                        ) : (
                          <span className="text-[11px] text-ink-muted">Pending</span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-semibold text-ink">
                        {sheet.questions.length > 0 ? `${sheet.aiMarks}/${sheet.maxMarks}` : "—"}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={sheet.status} />
                      </td>
                      <td className="px-3 py-3 text-right">
                        {canRun ? (
                          <Button size="sm" variant="secondary" onClick={() => runEvaluation(sheet.id)}>
                            <Sparkles className="h-3.5 w-3.5" /> Evaluate
                          </Button>
                        ) : busy ? (
                          <span className="text-[11px] font-medium text-primary-600">Processing…</span>
                        ) : (
                          <Link
                            to={`/staff/reviews?sheet=${sheet.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
                          >
                            Review <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
