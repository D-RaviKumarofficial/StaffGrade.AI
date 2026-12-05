import { useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  GraduationCap,
  Users,
  FilterX,
  ChevronLeft,
  ChevronRight,
  Mail,
  Building2,
  CalendarDays,
  UserCheck
} from "lucide-react";
import { useApp } from "../../store/AppContext";
import {
  Avatar,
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
import type { Status, Student } from "../../types";
import { cn } from "../../lib/utils";

type StudentForm = Omit<Student, "id">;

const emptyForm: StudentForm = {
  name: "",
  email: "",
  department: DEPARTMENTS[0],
  gradeLevel: CLASS_LEVELS[0],
  assignedStaffId: null,
  status: "Active"
};

const PAGE_SIZE = 8;

export default function AdminStudents() {
  const { data, addStudent, updateStudent, deleteStudent, pushToast } = useApp();
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [profile, setProfile] = useState<Student | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.students.filter((student) => {
      const matchesQuery =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        student.id.toLowerCase().includes(q);
      const matchesDept = department === "all" || student.department === department;
      const matchesStatus = status === "all" || student.status === status;
      return matchesQuery && matchesDept && matchesStatus;
    });
  }, [data.students, search, department, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const staffName = (id: string | null) =>
    data.staff.find((s) => s.id === id)?.name ?? "Unassigned";

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (student: Student) => {
    setEditing(student);
    setForm({
      name: student.name,
      email: student.email,
      department: student.department,
      gradeLevel: student.gradeLevel,
      assignedStaffId: student.assignedStaffId,
      status: student.status
    });
    setFormError("");
    setFormOpen(true);
  };

  const save = () => {
    if (!form.name.trim() || !form.email.trim()) {
      setFormError("Full name and email are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (editing) {
      updateStudent(editing.id, form);
      pushToast({ title: "Student updated", description: `${form.name}'s record was updated.`, variant: "success" });
    } else {
      addStudent(form);
      pushToast({ title: "Student added", description: `${form.name} was added to the student directory.`, variant: "success" });
    }
    setFormOpen(false);
  };

  const resetFilters = () => {
    setSearch("");
    setDepartment("all");
    setStatus("all");
    setPage(1);
  };

  const profileSheets = profile
    ? data.answerSheets.filter((s) => s.studentId === profile.id)
    : [];
  const assignedStaff = profile
    ? data.staff.find((s) => s.id === profile.assignedStaffId)
    : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student management"
        description="Add, edit and assign students to staff members across departments."
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add student
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total students", value: data.students.length, icon: GraduationCap, tone: "text-primary-600 bg-primary-50" },
          {
            label: "Active",
            value: data.students.filter((s) => s.status === "Active").length,
            icon: UserCheck,
            tone: "text-mint-600 bg-mint-50"
          },
          {
            label: "Assigned",
            value: data.students.filter((s) => s.assignedStaffId).length,
            icon: Users,
            tone: "text-sky-600 bg-sky-50"
          },
          {
            label: "Departments",
            value: new Set(data.students.map((s) => s.department)).size,
            icon: Building2,
            tone: "text-violet-600 bg-violet-50"
          }
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-3.5">
            <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", item.tone)}>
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
              placeholder="Search by name, email or ID…"
              className="w-full sm:max-w-xs"
            />
            <Select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setPage(1);
              }}
              className="sm:w-52"
            >
              <option value="all">All departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="sm:w-40"
            >
              <option value="all">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="On Leave">On Leave</option>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <FilterX className="h-4 w-4" /> Reset
            </Button>
            <Badge tone="slate">{filtered.length} results</Badge>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="h-6 w-6" />}
            title="No students found"
            description="Try adjusting your search or filters, or add a new student."
            action={
              <Button size="sm" onClick={openAdd}>
                <Plus className="h-4 w-4" /> Add student
              </Button>
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="bg-slate-50/60 text-left text-[11px] uppercase tracking-wide text-ink-muted">
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Student ID</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Class / Grade</th>
                  <th className="px-4 py-3 font-semibold">Assigned staff</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rows.map((student) => (
                  <tr key={student.id} className="transition hover:bg-shell/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={student.name} className="h-9 w-9" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{student.name}</p>
                          <p className="truncate text-[11px] text-ink-muted">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-soft">{student.id}</td>
                    <td className="px-4 py-3 text-ink-soft">{student.department}</td>
                    <td className="px-4 py-3 text-ink-soft">{student.gradeLevel}</td>
                    <td className="px-4 py-3">
                      {student.assignedStaffId ? (
                        <span className="text-ink-soft">{staffName(student.assignedStaffId)}</span>
                      ) : (
                        <Badge tone="amber">Unassigned</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={student.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setProfile(student)}
                          className="rounded-lg p-1.5 text-ink-muted transition hover:bg-primary-50 hover:text-primary-700"
                          title="View profile"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEdit(student)}
                          className="rounded-lg p-1.5 text-ink-muted transition hover:bg-primary-50 hover:text-primary-700"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(student)}
                          className="rounded-lg p-1.5 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit student" : "Add new student"}
        description={editing ? `Update ${editing.name}'s details.` : "Create a new student record and assign a staff member."}
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save}>{editing ? "Save changes" : "Add student"}</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="s-name" required className="sm:col-span-2">
            <Input
              id="s-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Ahmed Al Mansoori"
            />
          </Field>
          <Field label="Email address" htmlFor="s-email" required className="sm:col-span-2">
            <Input
              id="s-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="student@staffgrade.ai"
            />
          </Field>
          <Field label="Department" htmlFor="s-dept">
            <Select
              id="s-dept"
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
          <Field label="Class / Grade" htmlFor="s-level">
            <Select
              id="s-level"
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
          <Field label="Assigned staff" htmlFor="s-staff">
            <Select
              id="s-staff"
              value={form.assignedStaffId ?? ""}
              onChange={(e) => setForm({ ...form, assignedStaffId: e.target.value || null })}
            >
              <option value="">Unassigned</option>
              {data.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.department}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status" htmlFor="s-status">
            <Select
              id="s-status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as Status })}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="On Leave">On Leave</option>
            </Select>
          </Field>
          {formError && (
            <p className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </p>
          )}
        </div>
      </Modal>

      <Modal
        open={!!profile}
        onClose={() => setProfile(null)}
        title="Student profile"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setProfile(null)}>
              Close
            </Button>
            {profile && (
              <Button
                onClick={() => {
                  const current = profile;
                  setProfile(null);
                  openEdit(current);
                }}
              >
                <Pencil className="h-4 w-4" /> Edit student
              </Button>
            )}
          </>
        }
      >
        {profile && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-xl bg-shell p-4">
              <Avatar name={profile.name} className="h-14 w-14 text-base" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold text-ink">{profile.name}</p>
                <p className="text-sm text-ink-muted">{profile.email}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge tone="primary">{profile.id}</Badge>
                  <StatusBadge status={profile.status} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { label: "Department", value: profile.department, icon: Building2 },
                { label: "Class / Grade", value: profile.gradeLevel, icon: CalendarDays },
                { label: "Email", value: profile.email, icon: Mail },
                { label: "Assigned staff", value: staffName(profile.assignedStaffId), icon: Users }
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-2.5 rounded-lg border border-slate-100 p-3">
                  <item.icon className="mt-0.5 h-4 w-4 text-primary-600" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{item.label}</p>
                    <p className="text-sm font-medium text-ink">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {assignedStaff && (
              <div className="rounded-xl border border-primary-100 bg-primary-50/50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-primary-700">Assigned teacher</p>
                <div className="mt-2 flex items-center gap-3">
                  <Avatar name={assignedStaff.name} className="h-10 w-10" />
                  <div>
                    <p className="text-sm font-semibold text-ink">{assignedStaff.name}</p>
                    <p className="text-xs text-ink-muted">
                      {assignedStaff.designation} · {assignedStaff.department}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                Answer sheets submitted ({profileSheets.length})
              </p>
              {profileSheets.length === 0 ? (
                <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-xs text-ink-muted">
                  No answer sheets on record.
                </p>
              ) : (
                <div className="max-h-44 space-y-1.5 overflow-y-auto">
                  {profileSheets.map((sheet) => {
                    const exam = data.examinations.find((e) => e.id === sheet.examId);
                    return (
                      <div key={sheet.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink">{exam?.subject ?? "Examination"}</p>
                          <p className="text-[11px] text-ink-muted">{sheet.fileName}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs font-semibold text-ink">
                            {sheet.questions.length ? `${sheet.aiMarks}/${sheet.maxMarks}` : "—"}
                          </span>
                          <StatusBadge status={sheet.status} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteStudent(deleteTarget.id);
            pushToast({
              title: "Student removed",
              description: `${deleteTarget.name} and related answer sheets were deleted.`,
              variant: "error"
            });
          }
        }}
        title="Delete student record?"
        message={`This will permanently remove ${deleteTarget?.name ?? "this student"} and their answer sheets from the demo dataset. This action cannot be undone.`}
        confirmLabel="Delete student"
      />
    </div>
  );
}
