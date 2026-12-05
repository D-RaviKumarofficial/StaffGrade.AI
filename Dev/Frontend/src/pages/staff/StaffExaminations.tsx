import { useMemo, useRef, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  FileText,
  FilterX,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Target,
  FileCheck2,
  Upload,
  ClipboardList
} from "lucide-react";
import { useApp } from "../../store/AppContext";
import { getStaffScope } from "../../lib/scope";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  SearchInput,
  Select,
  StatusBadge
} from "../../components/ui/primitives";
import { Modal, ConfirmDialog } from "../../components/ui/Modal";
import { CLASS_LEVELS, DEPARTMENTS } from "../../data/mock";
import type { ExamStatus, Examination } from "../../types";
import { formatDate } from "../../lib/utils";

type ExamForm = Omit<Examination, "id" | "createdAt" | "staffId">;

const blankForm: ExamForm = {
  name: "",
  subject: "",
  department: DEPARTMENTS[0],
  gradeLevel: CLASS_LEVELS[0],
  examDate: new Date().toISOString().slice(0, 10),
  maxMarks: 100,
  questionPaper: "",
  answerKey: "",
  rubric: "",
  status: "Draft"
};

const PAGE_SIZE = 6;

function FilePicker({
  label,
  value,
  onChange,
  hint
}: {
  label: string;
  value: string;
  onChange: (name: string) => void;
  hint: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink">{label}</p>
          <p className="truncate text-[11px] text-ink-muted">{value || hint}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 bg-white"
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="h-3.5 w-3.5" /> Upload
        </Button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onChange(file.name);
        }}
      />
    </div>
  );
}

export default function StaffExaminations() {
  const { data, currentUser, addExam, updateExam, deleteExam, pushToast } = useApp();
  const scope = useMemo(() => getStaffScope(data, currentUser?.linkedId), [data, currentUser]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Examination | null>(null);
  const [form, setForm] = useState<ExamForm>(blankForm);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Examination | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scope.examinations.filter((exam) => {
      const matchesQuery =
        !q ||
        exam.name.toLowerCase().includes(q) ||
        exam.subject.toLowerCase().includes(q) ||
        exam.department.toLowerCase().includes(q);
      const matchesStatus = status === "all" || exam.status === status;
      return matchesQuery && matchesStatus;
    });
  }, [scope.examinations, search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openAdd = () => {
    setEditing(null);
    setForm(blankForm);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (exam: Examination) => {
    setEditing(exam);
    setForm({
      name: exam.name,
      subject: exam.subject,
      department: exam.department,
      gradeLevel: exam.gradeLevel,
      examDate: exam.examDate,
      maxMarks: exam.maxMarks,
      questionPaper: exam.questionPaper,
      answerKey: exam.answerKey,
      rubric: exam.rubric,
      status: exam.status
    });
    setFormError("");
    setFormOpen(true);
  };

  const save = () => {
    if (!form.name.trim() || !form.subject.trim()) {
      setFormError("Examination name and subject are required.");
      return;
    }
    if (!form.maxMarks || form.maxMarks <= 0) {
      setFormError("Maximum marks must be greater than zero.");
      return;
    }
    if (!currentUser?.linkedId) {
      setFormError("No staff profile is linked to this account.");
      return;
    }
    if (editing) {
      updateExam(editing.id, form);
      pushToast({ title: "Examination updated", description: form.name, variant: "success" });
    } else {
      const created = addExam({ ...form, staffId: currentUser.linkedId });
      pushToast({ title: "Examination created", description: `${created.name} is ready for answer sheet uploads.`, variant: "success" });
    }
    setFormOpen(false);
  };

  const sheetCount = (examId: string) => scope.answerSheets.filter((s) => s.examId === examId).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Examination setup"
        description="Create examinations with question papers, answer keys and marking rubrics."
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Create examination
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Examinations", value: scope.examinations.length, icon: FileText, tone: "text-primary-600 bg-primary-50" },
          { label: "In progress", value: scope.examinations.filter((e) => e.status === "In Progress").length, icon: ClipboardList, tone: "text-amber-600 bg-amber-50" },
          { label: "Completed", value: scope.examinations.filter((e) => e.status === "Completed").length, icon: FileCheck2, tone: "text-mint-600 bg-mint-50" },
          { label: "Answer sheets", value: scope.answerSheets.length, icon: Target, tone: "text-violet-600 bg-violet-50" }
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-3.5">
            <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.tone}`}>
              <item.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-lg font-extrabold leading-none text-ink">{item.value}</p>
              <p className="mt-0.5 text-[11px] font-medium text-ink-muted">{item.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search examinations…"
              className="w-full sm:max-w-xs"
            />
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="sm:w-44"
            >
              <option value="all">All statuses</option>
              <option value="Draft">Draft</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatus("all");
                setPage(1);
              }}
            >
              <FilterX className="h-4 w-4" /> Reset
            </Button>
            <Badge tone="slate">{filtered.length} results</Badge>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No examinations yet"
            description="Create your first examination and attach the question paper, answer key and rubric."
            action={
              <Button size="sm" onClick={openAdd}>
                <Plus className="h-4 w-4" /> Create examination
              </Button>
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="bg-slate-50/60 text-left text-[11px] uppercase tracking-wide text-ink-muted">
                  <th className="px-4 py-3 font-semibold">Examination</th>
                  <th className="px-4 py-3 font-semibold">Class / Dept</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Max marks</th>
                  <th className="px-4 py-3 font-semibold">Materials</th>
                  <th className="px-4 py-3 font-semibold">Sheets</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rows.map((exam) => {
                  const materials = [exam.questionPaper, exam.answerKey, exam.rubric].filter(Boolean).length;
                  return (
                    <tr key={exam.id} className="transition hover:bg-shell/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{exam.name}</p>
                        <p className="text-[11px] text-ink-muted">{exam.subject}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink-soft">{exam.gradeLevel}</p>
                        <p className="text-[11px] text-ink-muted">{exam.department}</p>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{formatDate(exam.examDate)}</td>
                      <td className="px-4 py-3 font-semibold text-ink">{exam.maxMarks}</td>
                      <td className="px-4 py-3">
                        <Badge tone={materials === 3 ? "mint" : materials > 0 ? "amber" : "slate"}>
                          {materials}/3 attached
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="primary">{sheetCount(exam.id)}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={exam.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(exam)}
                            className="rounded-lg p-1.5 text-ink-muted transition hover:bg-primary-50 hover:text-primary-700"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(exam)}
                            className="rounded-lg p-1.5 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-ink-muted">
          <span>
            Showing {rows.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
            {(currentPage - 1) * PAGE_SIZE + rows.length} of {filtered.length}
          </span>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <span className="px-2 font-semibold text-ink">
              {currentPage} / {totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit examination" : "Create examination"}
        description="Attach the question paper, answer key and marking rubric used by the AI evaluation engine."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save}>{editing ? "Save changes" : "Create examination"}</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Examination name" htmlFor="e-name" required className="sm:col-span-2">
            <Input
              id="e-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Data Structures — Midterm"
            />
          </Field>
          <Field label="Subject" htmlFor="e-subject" required>
            <Input
              id="e-subject"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g. Data Structures"
            />
          </Field>
          <Field label="Maximum marks" htmlFor="e-marks" required>
            <Input
              id="e-marks"
              type="number"
              min={1}
              value={form.maxMarks}
              onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
            />
          </Field>
          <Field label="Department" htmlFor="e-dept">
            <Select
              id="e-dept"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Class / Grade" htmlFor="e-level">
            <Select
              id="e-level"
              value={form.gradeLevel}
              onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })}
            >
              {CLASS_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Examination date" htmlFor="e-date">
            <Input
              id="e-date"
              type="date"
              value={form.examDate}
              onChange={(e) => setForm({ ...form, examDate: e.target.value })}
            />
          </Field>
          <Field label="Status" htmlFor="e-status">
            <Select
              id="e-status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as ExamStatus })}
            >
              <option value="Draft">Draft</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </Select>
          </Field>

          <div className="space-y-2 sm:col-span-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
              <CalendarDays className="h-3.5 w-3.5" /> Evaluation materials
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <FilePicker
                label="Question paper (PDF)"
                value={form.questionPaper}
                onChange={(name) => setForm({ ...form, questionPaper: name })}
                hint="No file attached"
              />
              <FilePicker
                label="Answer key (PDF)"
                value={form.answerKey}
                onChange={(name) => setForm({ ...form, answerKey: name })}
                hint="No file attached"
              />
              <FilePicker
                label="Rubric / marking scheme"
                value={form.rubric}
                onChange={(name) => setForm({ ...form, rubric: name })}
                hint="No file attached"
              />
            </div>
            <p className="text-[11px] text-ink-muted">
              Files are simulated in this demo and are not uploaded anywhere.
            </p>
          </div>

          {formError && (
            <p className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </p>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteExam(deleteTarget.id);
            pushToast({
              title: "Examination deleted",
              description: `${deleteTarget.name} and its ${sheetCount(deleteTarget.id)} answer sheets were removed.`,
              variant: "error"
            });
          }
        }}
        title="Delete examination?"
        message={`Deleting ${deleteTarget?.name ?? "this examination"} will also remove ${deleteTarget ? sheetCount(deleteTarget.id) : 0} associated answer sheets. This cannot be undone.`}
        confirmLabel="Delete examination"
      />
    </div>
  );
}
