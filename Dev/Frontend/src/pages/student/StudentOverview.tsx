import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  BadgeCheck,
  TrendingUp,
  ArrowRight,
  Award,
  Target,
  FileText,
  Download,
  Sparkles
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { useApp } from "../../store/AppContext";
import { PageHeader, Card, Badge, Button, ProgressBar, EmptyState } from "../../components/ui/primitives";
import { StatCard } from "../../components/StatCard";
import { formatDate, gradeFor } from "../../lib/utils";

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid #DAF3F1",
  boxShadow: "0 8px 24px -12px rgba(6,72,74,0.25)",
  fontSize: 12
};

export default function StudentOverview() {
  const { data, currentUser } = useApp();
  const student = data.students.find((s) => s.id === currentUser?.linkedId);

  const mySheets = useMemo(
    () => data.answerSheets.filter((s) => s.studentId === currentUser?.linkedId),
    [data.answerSheets, currentUser]
  );
  const published = mySheets.filter((s) => s.status === "Published");

  const totalExams = data.examinations.filter(
    (e) => e.department === student?.department
  ).length;
  const completed = mySheets.filter((s) => s.questions.length > 0).length;
  const average = published.length
    ? Math.round(published.reduce((sum, s) => sum + s.percentage, 0) / published.length)
    : 0;

  const performance = published.map((sheet) => {
    const exam = data.examinations.find((e) => e.id === sheet.examId);
    return {
      name: exam?.subject.split(" ")[0] ?? "Exam",
      full: exam?.subject ?? "Examination",
      percentage: sheet.percentage,
      marks: sheet.aiMarks,
      max: sheet.maxMarks
    };
  });

  const improvement = published
    .flatMap((sheet) => {
      const exam = data.examinations.find((e) => e.id === sheet.examId);
      return sheet.questions
        .filter((q) => q.maxMarks && q.awardedMarks / q.maxMarks < 0.6)
        .map((q) => ({
          id: `${sheet.id}-${q.id}`,
          subject: exam?.subject ?? "Examination",
          question: q.question,
          awarded: q.awardedMarks,
          max: q.maxMarks
        }));
    })
    .slice(0, 4);

  const publishedAvgGrade = gradeFor(average);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${currentUser?.name.split(" ")[0] ?? "Student"}`}
        description="Track your examination results and see where you can improve."
        actions={
          <Link to="/student/results">
            <Button>
              <Award className="h-4 w-4" /> View my results
            </Button>
          </Link>
        }
      />

      <Card className="relative overflow-hidden bg-primary-700 p-5 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              "radial-gradient(circle at 85% 20%, rgba(63,223,160,0.5), transparent 45%), radial-gradient(circle at 10% 90%, rgba(0,128,128,0.9), transparent 55%)"
          }}
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge className="bg-white/15 text-mint-200 ring-white/20">
              {student?.classYear ?? "Student"} · {student?.department ?? ""}
            </Badge>
            <h2 className="mt-2 font-display text-xl font-bold">
              {student?.name ?? currentUser?.name}
            </h2>
            <p className="mt-0.5 text-sm text-primary-100">
              <span className="font-mono">{student?.id}</span> · Academic Year 2025–26
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="font-display text-3xl font-extrabold">{average}%</p>
              <p className="text-[11px] font-medium text-primary-200">Average score</p>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
              <Sparkles className="h-6 w-6 text-mint-300" />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Examinations" value={totalExams} icon={BookOpen} tone="primary" sublabel="in your department" />
        <StatCard label="Completed Evaluations" value={completed} icon={CheckCircle2} tone="sky" sublabel="papers processed" />
        <StatCard label="Published Results" value={published.length} icon={BadgeCheck} tone="mint" sublabel="available to view" />
        <StatCard
          label="Average Marks"
          value={`${average}%`}
          icon={TrendingUp}
          tone={average >= 70 ? "mint" : average >= 50 ? "amber" : "rose"}
          trend={{ value: publishedAvgGrade.grade, up: average >= 50 }}
          sublabel="across published results"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Subject performance</h2>
              <p className="text-xs text-ink-muted">Your published results by subject</p>
            </div>
            <Badge tone="primary">{published.length} results</Badge>
          </div>
          {performance.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-xl bg-slate-50 text-center">
              <Award className="h-8 w-8 text-primary-300" />
              <p className="mt-2 text-sm font-semibold text-ink">No published results yet</p>
              <p className="text-xs text-ink-muted">Results appear here once your teacher publishes them.</p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={performance} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef4f3" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#7C8B92" }} />
                  <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#7C8B92" }} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#F0FAF9" }} />
                  <Bar dataKey="percentage" name="Score %" radius={[6, 6, 0, 0]} barSize={38}>
                    {performance.map((entry) => (
                      <Cell key={entry.full} fill={entry.percentage >= 70 ? "#19C584" : entry.percentage >= 50 ? "#008080" : "#F59E0B"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">Recent results</h2>
            <Link to="/student/results" className="text-xs font-semibold text-primary-600 hover:text-primary-700">
              All results
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {published.length === 0 ? (
              <p className="rounded-lg bg-slate-50 px-3 py-6 text-center text-xs text-ink-muted">
                No published results yet.
              </p>
            ) : (
              published.slice(0, 4).map((sheet) => {
                const exam = data.examinations.find((e) => e.id === sheet.examId);
                const grade = gradeFor(sheet.percentage);
                return (
                  <div key={sheet.id} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{exam?.subject}</p>
                      <p className="text-[11px] text-ink-muted">{formatDate(exam?.examDate)}</p>
                    </div>
                    <div className="text-right">
                      <Badge tone={grade.tone}>{grade.grade}</Badge>
                      <p className="mt-0.5 text-[11px] font-semibold text-ink">{sheet.percentage}%</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          {published.length > 0 && (
            <Link to="/student/results" className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-700">
              View all results <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Target className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-ink">Areas to improve</h2>
              <p className="text-xs text-ink-muted">Questions where you scored below 60%</p>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {improvement.length === 0 ? (
              <p className="rounded-lg bg-mint-50 px-3 py-6 text-center text-xs font-medium text-mint-700">
                Great work — no weak areas detected in published results.
              </p>
            ) : (
              improvement.map((item) => (
                <div key={item.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="amber">{item.subject}</Badge>
                    <span className="text-[11px] font-semibold text-ink">
                      {item.awarded}/{item.max}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-ink-soft">{item.question}</p>
                  <ProgressBar
                    value={(item.awarded / item.max) * 100}
                    tone="amber"
                    className="mt-2"
                  />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mint-50 text-mint-600">
              <Award className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-ink">Result snapshots</h2>
              <p className="text-xs text-ink-muted">Download a copy of your published results</p>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {published.length === 0 ? (
              <EmptyState
                icon={<Download className="h-5 w-5" />}
                title="Nothing to download yet"
                description="Published results will be available here."
              />
            ) : (
              published.slice(0, 3).map((sheet) => {
                const exam = data.examinations.find((e) => e.id === sheet.examId);
                return (
                  <div key={sheet.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{exam?.subject}</p>
                      <p className="text-[11px] text-ink-muted">
                        {sheet.aiMarks}/{sheet.maxMarks} · {sheet.percentage}%
                      </p>
                    </div>
                    <Link to="/student/results">
                      <Button size="sm" variant="outline">
                        <Download className="h-3.5 w-3.5" /> View
                      </Button>
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
