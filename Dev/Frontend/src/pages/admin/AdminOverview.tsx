import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  GraduationCap,
  Users,
  FileText,
  ScanLine,
  ClipboardList,
  BadgeCheck,
  ArrowRight,
  TrendingUp
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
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
import { PageHeader, Card, Badge, StatusBadge, Avatar, ProgressBar } from "../../components/ui/primitives";
import { StatCard } from "../../components/StatCard";
import { formatDate } from "../../lib/utils";
import { DEPARTMENTS } from "../../data/mock";

const chartTooltipStyle = {
  borderRadius: 10,
  border: "1px solid #DAF3F1",
  boxShadow: "0 8px 24px -12px rgba(6,72,74,0.25)",
  fontSize: 12
};

export default function AdminOverview() {
  const { data } = useApp();

  const metrics = useMemo(() => {
    const totalStudents = data.students.length;
    const totalStaff = data.staff.length;
    const totalExams = data.examinations.length;
    const evaluated = data.answerSheets.filter((s) =>
      ["AI Evaluated", "Pending Staff Review", "Approved", "Published"].includes(s.status)
    ).length;
    const pending = data.answerSheets.filter((s) =>
      ["Uploaded", "Validating", "Pending Staff Review"].includes(s.status)
    ).length;
    const published = data.answerSheets.filter((s) => s.status === "Published").length;
    return { totalStudents, totalStaff, totalExams, evaluated, pending, published };
  }, [data]);

  const departmentStats = useMemo(
    () =>
      DEPARTMENTS.map((dept) => ({
        name: dept.replace(" Engineering", "").replace(" Administration", " Admin"),
        full: dept,
        students: data.students.filter((s) => s.department === dept).length
      })),
    [data.students]
  );

  const activity = [
    { month: "Sep", uploads: 12, evaluations: 8 },
    { month: "Oct", uploads: 28, evaluations: 21 },
    { month: "Nov", uploads: 34, evaluations: 29 },
    { month: "Dec", uploads: 22, evaluations: 18 },
    { month: "Jan", uploads: 48, evaluations: 41 },
    { month: "Feb", uploads: 56, evaluations: 47 }
  ];

  const statusData = useMemo(() => {
    const groups = [
      { key: "Published", label: "Published", color: "#19C584" },
      { key: "Approved", label: "Approved", color: "#3FDFA0" },
      { key: "Pending Staff Review", label: "Pending Review", color: "#008080" },
      { key: "Validation Failed", label: "Validation Failed", color: "#F43F5E" }
    ];
    return groups
      .map((g) => ({
        ...g,
        value: data.answerSheets.filter((s) => s.status === g.key).length
      }))
      .filter((g) => g.value > 0);
  }, [data.answerSheets]);

  const recent = useMemo(
    () =>
      [...data.answerSheets]
        .sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))
        .slice(0, 5),
    [data.answerSheets]
  );

  const totalPapers = data.answerSheets.length;
  const completion = totalPapers
    ? Math.round(((metrics.published + data.answerSheets.filter((s) => s.status === "Approved").length) / totalPapers) * 100)
    : 0;

  const topStaff = useMemo(
    () =>
      data.staff
        .map((staff) => ({
          ...staff,
          assigned: data.students.filter((s) => s.assignedStaffId === staff.id).length
        }))
        .sort((a, b) => b.assigned - a.assigned)
        .slice(0, 4),
    [data.staff, data.students]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin overview"
        description="A snapshot of students, staff and AI evaluation activity across the institution."
        actions={
          <Badge tone="mint" dot>
            Live demo data
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total Students" value={metrics.totalStudents} icon={GraduationCap} tone="primary" trend={{ value: "4.2%", up: true }} sublabel="vs last term" />
        <StatCard label="Total Staff" value={metrics.totalStaff} icon={Users} tone="sky" trend={{ value: "2 new", up: true }} sublabel="this semester" />
        <StatCard label="Total Examinations" value={metrics.totalExams} icon={FileText} tone="violet" sublabel="across 5 departments" />
        <StatCard label="Evaluated Papers" value={metrics.evaluated} icon={ScanLine} tone="mint" trend={{ value: "18%", up: true }} sublabel="AI processed" />
        <StatCard label="Pending Evaluations" value={metrics.pending} icon={ClipboardList} tone="amber" sublabel="awaiting action" />
        <StatCard label="Published Results" value={metrics.published} icon={BadgeCheck} tone="mint" trend={{ value: "9%", up: true }} sublabel="visible to students" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Examination activity</h2>
              <p className="text-xs text-ink-muted">Uploads vs AI evaluations, last 6 months</p>
            </div>
            <Badge tone="primary">2025–26</Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activity} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="uploads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#008080" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#008080" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="evals" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3FDFA0" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#3FDFA0" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef4f3" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#7C8B92" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#7C8B92" }} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Area type="monotone" dataKey="uploads" stroke="#008080" strokeWidth={2} fill="url(#uploads)" name="Uploads" />
                <Area type="monotone" dataKey="evaluations" stroke="#3FDFA0" strokeWidth={2} fill="url(#evals)" name="Evaluations" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center gap-5 text-xs text-ink-muted">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary-600" /> Uploads</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-mint-400" /> AI evaluations</span>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-ink">Evaluation progress</h2>
          <p className="text-xs text-ink-muted">Distribution of answer sheet statuses</p>
          <div className="relative mx-auto mt-2 h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={3}
                  stroke="none"
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={chartTooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-extrabold text-ink">{totalPapers}</span>
              <span className="text-[11px] font-medium text-ink-muted">Total papers</span>
            </div>
          </div>
          <div className="mt-2 space-y-2">
            {statusData.map((entry) => (
              <div key={entry.key} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-ink-soft">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                  {entry.label}
                </span>
                <span className="font-semibold text-ink">{entry.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Students by department</h2>
              <p className="text-xs text-ink-muted">Enrolment split across departments</p>
            </div>
            <TrendingUp className="h-4 w-4 text-primary-500" />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef4f3" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#7C8B92" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#7C8B92" }} allowDecimals={false} />
                <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "#F0FAF9" }} />
                <Bar dataKey="students" name="Students" radius={[6, 6, 0, 0]} fill="#008080" barSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">Staff workload</h2>
            <Link to="/admin/staff" className="text-xs font-semibold text-primary-600 hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="mt-4 flex-1 space-y-4">
            {topStaff.map((staff) => (
              <div key={staff.id} className="flex items-center gap-3">
                <Avatar name={staff.name} className="h-9 w-9" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{staff.name}</p>
                  <p className="text-[11px] text-ink-muted">{staff.department}</p>
                  <ProgressBar
                    value={Math.min(100, (staff.assigned / 6) * 100)}
                    tone="primary"
                    className="mt-1.5"
                  />
                </div>
                <Badge tone="primary">{staff.assigned}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Recent submissions</h2>
              <p className="text-xs text-ink-muted">Latest answer sheets across all examinations</p>
            </div>
            <Badge tone="slate">{recent.length} recent</Badge>
          </div>
          <div className="table-scroll">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-ink-muted">
                  <th className="px-5 py-2.5 font-semibold">Student</th>
                  <th className="px-3 py-2.5 font-semibold">Examination</th>
                  <th className="px-3 py-2.5 font-semibold">Marks</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recent.map((sheet) => {
                  const exam = data.examinations.find((e) => e.id === sheet.examId);
                  return (
                    <tr key={sheet.id} className="transition hover:bg-shell/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={sheet.studentName} className="h-8 w-8" />
                          <div>
                            <p className="font-semibold text-ink">{sheet.studentName}</p>
                            <p className="text-[11px] text-ink-muted">{sheet.registerNumber}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-ink-soft">{exam?.subject ?? "—"}</p>
                        <p className="text-[11px] text-ink-muted">{formatDate(exam?.examDate)}</p>
                      </td>
                      <td className="px-3 py-3 font-semibold text-ink">
                        {sheet.status === "Uploaded" ? "—" : `${sheet.aiMarks}/${sheet.maxMarks}`}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={sheet.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-ink">Publishing progress</h2>
          <p className="text-xs text-ink-muted">Approved + published results</p>
          <div className="mt-4 flex items-center justify-center">
            <div className="relative flex h-32 w-32 items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#EAF4F3" strokeWidth="12" />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="#008080"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${(completion / 100) * 326.7} 326.7`}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="font-display text-2xl font-extrabold text-ink">{completion}%</span>
                <span className="text-[10px] font-medium text-ink-muted">complete</span>
              </div>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-shell px-3 py-2 text-xs">
              <span className="text-ink-soft">Published</span>
              <span className="font-bold text-mint-700">{metrics.published}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-shell px-3 py-2 text-xs">
              <span className="text-ink-soft">Approved, awaiting publish</span>
              <span className="font-bold text-primary-700">
                {data.answerSheets.filter((s) => s.status === "Approved").length}
              </span>
            </div>
            <Link
              to="/admin/students"
              className="flex items-center justify-between rounded-lg bg-primary-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-700"
            >
              Manage students <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
