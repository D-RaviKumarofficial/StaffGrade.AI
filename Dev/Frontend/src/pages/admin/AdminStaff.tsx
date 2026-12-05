import { useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Users,
  GraduationCap,
  FilterX,
  ChevronLeft,
  ChevronRight,
  Mail,
  Building2,
  BadgeCheck,
  UserRound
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
import { DEPARTMENTS } from "../../data/mock";
import type { Staff, Status } from "../../types";
import { cn } from "../../lib/utils";

type StaffForm = Omit<Staff, "id">;

const emptyForm: StaffForm = {
  name: "",
  email: "",
  department: DEPARTMENTS[0],
  designation: "Lecturer",
  status: "Active"
};

const PAGE_SIZE = 6;

export default function AdminStaff() {
  const { data, addStaff, updateStaff, deleteStaff, pushToast } = useApp();
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Staff | null>(null);
  const [form, setForm] = useState<StaffForm>(emptyForm);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Staff | null>(null);
  const [profile, setProfile] = useState<Staff | null>(null);

  const assignedCount = (id: string) => data.students.filter((s) => s.assignedStaffId === id).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.staff.filter((member) => {
      const matchesQuery =
        !q ||
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.id.toLowerCase().includes(q);
      const matchesDept = department === "all" || member.department === department;
      const matchesStatus = status === "all" || member.status === status;
      return matchesQuery && matchesDept && matchesStatus;
    });
  }, [data.staff, search, department, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (member: Staff) => {
    setEditing(member);
    setForm({
      name: member.name,
      email: member.email,
      department: member.department,
      designation: member.designation,
      status: member.status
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
      updateStaff(editing.id, form);
      pushToast({ title: "Staff updated", description: `${form.name}'s profile was updated.`, variant: "success" });
    } else {
      addStaff(form);
      pushToast({ title: "Staff added", description: `${form.name} joined ${form.department}.`, variant: "success" });
    }
    setFormOpen(false);
  };

  const resetFilters = () => {
    setSearch("");
    setDepartment("all");
    setStatus("all");
    setPage(1);
  };

  const profileStudents = profile
    ? data.students.filter((s) => s.assignedStaffId === profile.id)
    : [];
  const profileExams = profile
    ? data.examinations.filter((e) => e.staffId === profile.id)
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Staff management"
        description="Manage teaching staff, departments and student allocations."
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add staff
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total staff", value: data.staff.length, icon: Users, tone: "text-primary-600 bg-primary-50" },
          {
            label: "Active",
            value: data.staff.filter((s) => s.status === "Active").length,
            icon: BadgeCheck,
            tone: "text-mint-600 bg-mint-50"
          },
          {
            label: "Students assigned",
            value: data.students.filter((s) => s.assignedStaffId).length,
            icon: GraduationCap,
            tone: "text-sky-600 bg-sky-50"
          },
          {
            label: "Departments",
            value: new Set(data.staff.map((s) => s.department)).size,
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
              className="sm:w-36"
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
            icon={<Users className="h-6 w-6" />}
            title="No staff found"
            description="Adjust your filters or add a new staff member."
            action={
              <Button size="sm" onClick={openAdd}>
                <Plus className="h-4 w-4" /> Add staff
              </Button>
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="bg-slate-50/60 text-left text-[11px] uppercase tracking-wide text-ink-muted">
                  <th className="px-4 py-3 font-semibold">Staff member</th>
                  <th className="px-4 py-3 font-semibold">Staff ID</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Designation</th>
                  <th className="px-4 py-3 font-semibold">Assigned students</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rows.map((member) => {
                  const count = assignedCount(member.id);
                  return (
                    <tr key={member.id} className="transition hover:bg-shell/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={member.name} className="h-9 w-9" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{member.name}</p>
                            <p className="truncate text-[11px] text-ink-muted">{member.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-soft">{member.id}</td>
                      <td className="px-4 py-3 text-ink-soft">{member.department}</td>
                      <td className="px-4 py-3 text-ink-soft">{member.designation}</td>
                      <td className="px-4 py-3">
                        <Badge tone={count > 0 ? "primary" : "slate"}>{count} students</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={member.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setProfile(member)}
                            className="rounded-lg p-1.5 text-ink-muted transition hover:bg-primary-50 hover:text-primary-700"
                            title="View profile"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEdit(member)}
                            className="rounded-lg p-1.5 text-ink-muted transition hover:bg-primary-50 hover:text-primary-700"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(member)}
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
        title={editing ? "Edit staff member" : "Add new staff member"}
        description={editing ? `Update ${editing.name}'s details.` : "Create a staff profile to allocate students and examinations."}
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save}>{editing ? "Save changes" : "Add staff"}</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="t-name" required className="sm:col-span-2">
            <Input
              id="t-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Dr. Sarah Khan"
            />
          </Field>
          <Field label="Email address" htmlFor="t-email" required className="sm:col-span-2">
            <Input
              id="t-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="staff@staffgrade.ai"
            />
          </Field>
          <Field label="Department" htmlFor="t-dept">
            <Select
              id="t-dept"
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
          <Field label="Designation" htmlFor="t-designation">
            <Select
              id="t-designation"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
            >
              {["Professor", "Associate Professor", "Senior Lecturer", "Lecturer", "Teaching Assistant"].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status" htmlFor="t-status" className="sm:col-span-2">
            <Select
              id="t-status"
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
        title="Staff profile"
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
                <Pencil className="h-4 w-4" /> Edit staff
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
                  <Badge tone="sky">{profile.designation}</Badge>
                  <StatusBadge status={profile.status} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { label: "Department", value: profile.department, icon: Building2 },
                { label: "Designation", value: profile.designation, icon: UserRound },
                { label: "Assigned students", value: `${assignedCount(profile.id)} students`, icon: GraduationCap },
                { label: "Examinations created", value: `${profileExams.length} exams`, icon: BadgeCheck }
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

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                Assigned students ({profileStudents.length})
              </p>
              {profileStudents.length === 0 ? (
                <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-xs text-ink-muted">
                  No students assigned yet.
                </p>
              ) : (
                <div className="grid max-h-52 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {profileStudents.map((student) => (
                    <div key={student.id} className="flex items-center gap-2.5 rounded-lg border border-slate-100 px-3 py-2">
                      <Avatar name={student.name} className="h-8 w-8" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">{student.name}</p>
                        <p className="truncate text-[11px] text-ink-muted">
                          {student.gradeLevel} · {student.id}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-primary-50/60 px-3 py-2.5 text-xs text-primary-800">
              <Mail className="h-4 w-4 shrink-0" />
              Contact {profile.name.split(" ")[0]} at {profile.email}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteStaff(deleteTarget.id);
            pushToast({
              title: "Staff removed",
              description: `${deleteTarget.name} was removed and their students unassigned.`,
              variant: "error"
            });
          }
        }}
        title="Delete staff member?"
        message={`This will remove ${deleteTarget?.name ?? "this staff member"} from the dataset and unassign ${deleteTarget ? assignedCount(deleteTarget.id) : 0} students. This cannot be undone.`}
        confirmLabel="Delete staff"
      />
    </div>
  );
}
