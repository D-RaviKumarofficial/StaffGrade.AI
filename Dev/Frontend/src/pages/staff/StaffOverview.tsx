import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  GraduationCap,
  FileText,
  UploadCloud,
  ScanLine,
  ClipboardList,
  BadgeCheck,
  Plus,
  ArrowRight,
  ClipboardCheck,
  Sparkles
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { useApp } from "../../store/AppContext";
import { getStaffScope } from "../../lib/scope";
import { PageHeader, Card, Badge, StatusBadge, Avatar, Button, ProgressBar } from "../../components/ui/primitives";
import { StatCard } from "../../components/StatCard";
import { formatDate, gradeFor } from "../../lib/utils";

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid #DAF3F1",
  boxShadow: "0 8px 24px -12px rgba(6,72,74,0.25)",
  fontSize: 12
};

export default function StaffOverview() {
  const { data, currentUser } = useApp();
  const scope = useMemo(
    () => getStaffScope(data, currentUser?.linkedId),
    [data, currentUser]
  );

  const completed = scope.answerSheets.filter((s) => s.questions.length > 0).length;
  const pending = scope.answerSheets.filter((s) => s.status === "Pending Staff Review").length;
  const published = scope.answerSheets.filter((s) => s.status === "Published").length;
  const approved = scope.answerSheets.filter((s) => s.status === "Approved").length;

  const statusData = useMemo(() => {
    const groups = [
      { key: "Published", label: "Published", color: "#19C584" },
      { key: "Approved", label: "Approved", color: "#3FDFA0" },
      { key: "Pending Staff Review", label: "Pending review", color: "#008080" },
      { key: "AI Evaluated", label: "AI evaluated", color: "#38BDF8" },
      { key: "Validation Failed", label: "Validation failed", color: "#F43F5E" }
    ];
    return groups
      .map((g) => ({ ...g, value: scope.answerSheets.filter((s) => s.status === g.key).length }))
      .filter((g) => g.value > 0);
  }, [scope.answerSheets]);

  const trend = [
    { week: "W1", evaluated: 4, published: 1 },
    { week: "W2", evaluated: 9, published: 3 },
    { week: "W3", evaluated: 14, published: 6 },
    { week: "W4", evaluated: 19, published: 11 },
    { week: "W5", evaluated: 26, published: 15 },
    { week: "W6", evaluated: 32, published: 21 }
  ];

  const recent = useMemo(
    () =>
      [...scope.answerSheets]
        .sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))
        .slice(0, 5),
    [scope.answerSheets]
  );

  const avg =
    scope.answerSheets.filter((s) => s.questions.length > 0).length > 0
      ? Math.round(
          scope.answerSheets
            .filter((s) => s.questions.length > 0)
            .reduce((sum, s) => sum + s.percentage, 0) /
            scope.answerSheets.filter((s) => s.questions.length > 0).length
        )
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${currentUser?.name.split(" ")[0] ?? "Staff"}`}
        description="Track your examinations, answer sheet uploads and AI evaluation progress."
        actions={
          <>
            <Link to="/staff/upload">
              <Button variant="secondary">
                <UploadCloud className="h-4 w-4" /> Bulk upload
              </Button>
            </Link>
            <Link to="/staff/examinations">
              <Button>
                <Plus className="h-4 w-4" /> New examination
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Assigned Students" value={scope.students.length} icon={GraduationCap} tone="primary" sublabel="under your supervision" />
        <StatCard label="Total Examinations" value={scope.examinations.length} icon={FileText} tone="violet" sublabel="created by you" />
        <StatCard label="Uploaded Answer Sheets" value={scope.answerSheets.length} icon={UploadCloud} tone="sky" sublabel="across all exams" />
        <StatCard label="AI Evaluations Completed" value={completed} icon={ScanLine} tone="mint" trend={{ value: `${avg}% avg`, up: true }} sublabel="average score" />
        <StatCard label="Pending Reviews" value={pending} icon={ClipboardList} tone="amber" sublabel="need your action" />
        <StatCard label="Published Results" value={published} icon={BadgeCheck} tone="mint" sublabel={approved ? `${approved} approved awaiting publish` : "visible to students"} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Evaluation throughput</h2>
              <p className="text-xs text-ink-muted">Papers evaluated and published over 6 weeks</p>
            </div>
            <Badge tone="primary">This term</Badge>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="evalTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#008080" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#008080" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="pubTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3FDFA0" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#3FDFA0" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef4f3" vertical={false} />
                <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#7C8B92" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#7C8B92" }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="evaluated" stroke="#008080" strokeWidth={2} fill="url(#evalTrend)" name="Evaluated" />
                <Area type="monotone" dataKey="published" stroke="#3FDFA0" strokeWidth={2} fill="url(#pubTrend)" name="Published" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-ink">Workflow status</h2>
          <p className="text-xs text-ink-muted">Where your answer sheets stand</p>
          <div className="relative mx-auto mt-2 h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="label" innerRadius={46} outerRadius={64} paddingAngle={3} stroke="none">
                  {statusData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-xl font-extrabold text-ink">{scope.answerSheets.length}</span>
              <span className="text-[10px] font-medium text-ink-muted">papers</span>
            </div>
          </div>
          <div className="mt-1 space-y-2">
            {statusData.length === 0 ? (
              <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-xs text-ink-muted">
                No answer sheets uploaded yet.
              </p>
            ) : (
              statusData.map((entry) => (
                <div key={entry.key} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-ink-soft">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                    {entry.label}
                  </span>
                  <span className="font-semibold text-ink">{entry.value}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Recent answer sheets</h2>
              <p className="text-xs text-ink-muted">Latest activity from your examinations</p>
            </div>
            <Link to="/staff/reviews" className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700">
              Review all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="rounded-lg bg-slate-50 px-3 py-8 text-center text-xs text-ink-muted">
              No answer sheets yet. Upload a batch to get started.
            </p>
          ) : (
            <div className="space-y-1.5">
              {recent.map((sheet) => {
                const exam = data.examinations.find((e) => e.id === sheet.examId);
                const grade = gradeFor(sheet.percentage);
                return (
                  <div key={sheet.id} className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2.5">
                    <Avatar name={sheet.studentName} className="h-9 w-9" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{sheet.studentName}</p>
                      <p className="truncate text-[11px] text-ink-muted">
                        {exam?.subject} · {sheet.registerNumber}
                      </p>
                    </div>
                    {sheet.questions.length > 0 && (
                      <Badge tone={grade.tone}>{grade.grade}</Badge>
                    )}
                    <StatusBadge status={sheet.status} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                <Sparkles className="h-4 w-4" />
              </span>
              <h2 className="font-display text-base font-bold text-ink">Quick actions</h2>
            </div>
            <div className="mt-3 space-y-2">
              <Link to="/staff/upload" className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5 text-sm font-medium text-ink-soft transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700">
                <span className="flex items-center gap-2.5">
                  <UploadCloud className="h-4 w-4" /> Upload answer sheets
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link to="/staff/reviews" className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5 text-sm font-medium text-ink-soft transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700">
                <span className="flex items-center gap-2.5">
                  <ClipboardCheck className="h-4 w-4" /> Review AI evaluations
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link to="/staff/examinations" className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5 text-sm font-medium text-ink-soft transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700">
                <span className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4" /> Create examination
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-bold text-ink">Examinations</h2>
            <p className="text-xs text-ink-muted">Your active assessment cycle</p>
            <div className="mt-3 space-y-3">
              {scope.examinations.slice(0, 3).map((exam) => {
                const sheets = scope.answerSheets.filter((s) => s.examId === exam.id);
                const done = sheets.filter((s) => s.questions.length > 0).length;
                const pct = sheets.length ? Math.round((done / sheets.length) * 100) : 0;
                return (
                  <div key={exam.id}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-ink">{exam.subject}</span>
                      <span className="text-ink-muted">{pct}%</span>
                    </div>
                    <p className="text-[11px] text-ink-muted">{formatDate(exam.examDate)}</p>
                    <ProgressBar value={pct} tone={pct === 100 ? "mint" : "primary"} className="mt-1.5" />
                  </div>
                );
              })}
              {scope.examinations.length === 0 && (
                <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-xs text-ink-muted">
                  No examinations created yet.
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
