import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ClipboardCheck,
  FilterX,
  ChevronLeft,
  ChevronRight,
  Eye,
  BadgeCheck,
  Send,
  Sparkles,
  AlertTriangle,
  FileText
} from "lucide-react";
import { useApp } from "../../store/AppContext";
import { getStaffScope } from "../../lib/scope";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SearchInput,
  Select,
  StatusBadge,
  ProgressBar
} from "../../components/ui/primitives";
import { ConfirmDialog } from "../../components/ui/Modal";
import { formatDate, gradeFor } from "../../lib/utils";

const PAGE_SIZE = 8;

export default function StaffReviews() {
  const { data, currentUser, publishSheet, publishMany, pushToast } = useApp();
  const navigate = useNavigate();
  const scope = useMemo(() => getStaffScope(data, currentUser?.linkedId), [data, currentUser]);

  const [search, setSearch] = useState("");
  const [examFilter, setExamFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [publishTarget, setPublishTarget] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scope.answerSheets.filter((sheet) => {
      const exam = scope.examinations.find((e) => e.id === sheet.examId);
      const matchesQuery =
        !q ||
        sheet.studentName.toLowerCase().includes(q) ||
        sheet.registerNumber.toLowerCase().includes(q) ||
        (exam?.subject ?? "").toLowerCase().includes(q);
      const matchesExam = examFilter === "all" || sheet.examId === examFilter;
      const matchesStatus = statusFilter === "all" || sheet.status === statusFilter;
      return matchesQuery && matchesExam && matchesStatus;
    });
  }, [scope.answerSheets, scope.examinations, search, examFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const approvedIds = scope.answerSheets.filter((s) => s.status === "Approved").map((s) => s.id);

  const stats = [
    { label: "Total papers", value: scope.answerSheets.length, tone: "text-primary-600 bg-primary-50", icon: ClipboardCheck },
    { label: "AI evaluated", value: scope.answerSheets.filter((s) => s.questions.length > 0).length, tone: "text-sky-600 bg-sky-50", icon: Sparkles },
    { label: "Pending review", value: scope.answerSheets.filter((s) => s.status === "Pending Staff Review").length, tone: "text-amber-600 bg-amber-50", icon: AlertTriangle },
    { label: "Approved", value: scope.answerSheets.filter((s) => s.status === "Approved").length, tone: "text-mint-600 bg-mint-50", icon: BadgeCheck }
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Evaluation review"
        description="Inspect AI-generated marks, adjust them against the rubric, then approve and publish."
        actions={
          <Button
            onClick={() => setBulkOpen(true)}
            disabled={approvedIds.length === 0}
          >
            <Send className="h-4 w-4" /> Publish approved ({approvedIds.length})
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((item) => (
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
              placeholder="Search student, register no. or exam…"
              className="w-full sm:max-w-xs"
            />
            <Select
              value={examFilter}
              onChange={(e) => {
                setExamFilter(e.target.value);
                setPage(1);
              }}
              className="sm:w-56"
            >
              <option value="all">All examinations</option>
              {scope.examinations.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.subject}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="sm:w-48"
            >
              <option value="all">All statuses</option>
              {["Uploaded", "Validating", "Validation Failed", "AI Evaluated", "Pending Staff Review", "Approved", "Published"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setExamFilter("all");
                setStatusFilter("all");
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
            title="No answer sheets match"
            description="Adjust your filters, or upload and evaluate answer sheets first."
            action={
              <Link to="/staff/upload">
                <Button size="sm" variant="secondary">
                  Bulk upload
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="table-scroll">
            <table className="w-full min-w-[940px] text-sm">
              <thead>
                <tr className="bg-slate-50/60 text-left text-[11px] uppercase tracking-wide text-ink-muted">
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Examination</th>
                  <th className="px-4 py-3 font-semibold">AI marks</th>
                  <th className="px-4 py-3 font-semibold">Max marks</th>
                  <th className="px-4 py-3 font-semibold">Score</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Review action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rows.map((sheet) => {
                  const exam = scope.examinations.find((e) => e.id === sheet.examId);
                  const grade = gradeFor(sheet.percentage);
                  const evaluated = sheet.questions.length > 0;
                  return (
                    <tr key={sheet.id} className="transition hover:bg-shell/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={sheet.studentName} className="h-9 w-9" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{sheet.studentName}</p>
                            <p className="font-mono text-[11px] text-ink-muted">{sheet.registerNumber}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink-soft">{exam?.name ?? "—"}</p>
                        <p className="text-[11px] text-ink-muted">{formatDate(exam?.examDate)}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink">
                        {evaluated ? sheet.aiMarks : "—"}
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{sheet.maxMarks}</td>
                      <td className="px-4 py-3">
                        {evaluated ? (
                          <div className="w-28">
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-ink">{sheet.percentage}%</span>
                              <Badge tone={grade.tone}>{grade.grade}</Badge>
                            </div>
                            <ProgressBar
                              value={sheet.percentage}
                              tone={sheet.percentage >= 70 ? "mint" : sheet.percentage >= 50 ? "primary" : "rose"}
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-ink-muted">Not evaluated</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={sheet.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {sheet.status === "Approved" && (
                            <Button size="sm" variant="mint" onClick={() => setPublishTarget(sheet.id)}>
                              <Send className="h-3.5 w-3.5" /> Publish
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              sheet.questions.length > 0
                                ? navigate(`/staff/reviews/${sheet.id}`)
                                : navigate(`/staff/reviews/${sheet.id}`)
                            }
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {sheet.questions.length > 0 ? "Review" : "Open"}
                          </Button>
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

      <ConfirmDialog
        open={!!publishTarget}
        onClose={() => setPublishTarget(null)}
        onConfirm={() => {
          if (publishTarget) {
            publishSheet(publishTarget);
            pushToast({ title: "Result published", description: "The student can now view this result.", variant: "success" });
          }
        }}
        title="Publish this result?"
        message="Publishing makes the result immediately visible to the student. You can't unpublish in this demo."
        confirmLabel="Publish result"
        tone="primary"
      />

      <ConfirmDialog
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        onConfirm={() => {
          publishMany(approvedIds);
          pushToast({
            title: `${approvedIds.length} results published`,
            description: "Students can now view their published results.",
            variant: "success"
          });
        }}
        title="Publish all approved results?"
        message={`This will publish ${approvedIds.length} approved result${approvedIds.length === 1 ? "" : "s"} and make them visible to students.`}
        confirmLabel="Publish all"
        tone="primary"
      />
    </div>
  );
}
