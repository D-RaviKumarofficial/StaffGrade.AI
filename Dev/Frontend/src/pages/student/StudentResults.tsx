import { useMemo, useState } from "react";
import {
  Award,
  Download,
  Eye,
  FileText,
  BadgeCheck,
  TrendingUp,
  CheckCircle2,
  XCircle,
  MessageSquare,
  GraduationCap,
  FilterX
} from "lucide-react";
import { useApp } from "../../store/AppContext";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  SearchInput,
  Select,
  StatusBadge
} from "../../components/ui/primitives";
import { Modal } from "../../components/ui/Modal";
import type { AnswerSheet } from "../../types";
import { formatDate, formatDateTime, gradeFor } from "../../lib/utils";

export default function StudentResults() {
  const { data, currentUser, pushToast } = useApp();
  const student = data.students.find((s) => s.id === currentUser?.linkedId);

  const published = useMemo(
    () =>
      data.answerSheets
        .filter(
          (s) => s.studentId === currentUser?.linkedId && s.status === "Published"
        )
        .sort((a, b) => +new Date(b.publishedAt ?? 0) - +new Date(a.publishedAt ?? 0)),
    [data.answerSheets, currentUser]
  );

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [detail, setDetail] = useState<AnswerSheet | null>(null);

  const subjects = useMemo(
    () =>
      Array.from(
        new Set(
          published.map(
            (s) => data.examinations.find((e) => e.id === s.examId)?.subject ?? ""
          )
        )
      ).filter(Boolean),
    [published, data.examinations]
  );

  const filtered = published.filter((sheet) => {
    const exam = data.examinations.find((e) => e.id === sheet.examId);
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (exam?.name ?? "").toLowerCase().includes(q) ||
      (exam?.subject ?? "").toLowerCase().includes(q);
    const matchesSubject = subjectFilter === "all" || exam?.subject === subjectFilter;
    return matchesQuery && matchesSubject;
  });

  const average = published.length
    ? Math.round(published.reduce((sum, s) => sum + s.percentage, 0) / published.length)
    : 0;
  const best = published.reduce(
    (top, s) => (s.percentage > (top?.percentage ?? -1) ? s : top),
    published[0]
  );

  const examOf = (sheet: AnswerSheet | null) =>
    sheet ? data.examinations.find((e) => e.id === sheet.examId) : undefined;

  const downloadReport = (sheet: AnswerSheet) => {
    const exam = examOf(sheet);
    const lines = [
      "StaffGrade.AI — Examination Result Report",
      "==========================================",
      `Student: ${student?.name ?? currentUser?.name}`,
      `Student ID: ${student?.id ?? "—"}`,
      `Register No: ${sheet.registerNumber}`,
      `Department: ${student?.department ?? "—"} · ${student?.classYear ?? ""}`,
      "",
      `Examination: ${exam?.name ?? "—"}`,
      `Subject: ${exam?.subject ?? "—"}`,
      `Exam Date: ${formatDate(exam?.examDate)}`,
      `Published: ${formatDateTime(sheet.publishedAt)}`,
      "",
      `Total Marks: ${sheet.aiMarks} / ${sheet.maxMarks}`,
      `Percentage: ${sheet.percentage}%`,
      `Grade: ${gradeFor(sheet.percentage).grade}`,
      "",
      "Question-wise evaluation",
      "------------------------"
    ];
    sheet.questions.forEach((q) => {
      lines.push(`Q${q.id}: ${q.question}`);
      lines.push(`  Awarded: ${q.awardedMarks}/${q.maxMarks}`);
      lines.push(`  Feedback: ${q.aiFeedback}`);
    });
    if (sheet.staffComment) {
      lines.push("", `Staff comment: ${sheet.staffComment}`);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `StaffGrade_Result_${(exam?.subject ?? "Exam").replace(/\s+/g, "_")}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    pushToast({
      title: "Report downloaded",
      description: `Result report for ${exam?.subject ?? "examination"} saved to your device.`,
      variant: "success"
    });
  };

  const detailExam = examOf(detail);
  const detailGrade = detail ? gradeFor(detail.percentage) : null;
  const weak = detail
    ? detail.questions.filter((q) => q.maxMarks && q.awardedMarks / q.maxMarks < 0.6)
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="My results"
        description="View your published examination results and detailed question-wise feedback."
        actions={<Badge tone="mint" dot>{published.length} published</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint-50 text-mint-600">
            <BadgeCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-xl font-extrabold text-ink">{published.length}</p>
            <p className="text-xs text-ink-muted">Published results</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-xl font-extrabold text-ink">{average}%</p>
            <p className="text-xs text-ink-muted">Average score</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Award className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-xl font-extrabold text-ink">
              {best ? gradeFor(best.percentage).grade : "—"}
            </p>
            <p className="text-xs text-ink-muted">
              Best result{best ? ` · ${best.percentage}%` : ""}
            </p>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search results…"
              className="w-full sm:max-w-xs"
            />
            <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="sm:w-52">
              <option value="all">All subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setSubjectFilter("all");
            }}
          >
            <FilterX className="h-4 w-4" /> Reset
          </Button>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Award className="h-6 w-6" />}
            title={published.length === 0 ? "No published results yet" : "No results match your filters"}
            description={
              published.length === 0
                ? "Your results will appear here once your teacher approves and publishes them."
                : "Try a different search or subject filter."
            }
            action={
              published.length > 0 ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setSubjectFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((sheet) => {
              const exam = data.examinations.find((e) => e.id === sheet.examId);
              const grade = gradeFor(sheet.percentage);
              return (
                <div
                  key={sheet.id}
                  className="group rounded-xl border border-slate-100 bg-white p-4 transition hover:border-primary-200 hover:shadow-card"
                >
                  <div className="flex items-start justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                      <FileText className="h-4 w-4" />
                    </span>
                    <Badge tone={grade.tone}>{grade.grade}</Badge>
                  </div>
                  <p className="mt-2.5 line-clamp-1 text-sm font-bold text-ink">{exam?.subject}</p>
                  <p className="line-clamp-1 text-[11px] text-ink-muted">{exam?.name}</p>
                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <p className="font-display text-2xl font-extrabold leading-none text-ink">
                        {sheet.aiMarks}
                        <span className="text-sm font-semibold text-ink-muted">/{sheet.maxMarks}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">{sheet.percentage}% score</p>
                    </div>
                    <StatusBadge status={sheet.status} />
                  </div>
                  <ProgressBar
                    value={sheet.percentage}
                    tone={sheet.percentage >= 70 ? "mint" : sheet.percentage >= 50 ? "primary" : "amber"}
                    className="mt-2.5"
                  />
                  <div className="mt-3 flex items-center gap-2">
                    <Button size="sm" className="flex-1" onClick={() => setDetail(sheet)}>
                      <Eye className="h-3.5 w-3.5" /> View details
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => downloadReport(sheet)} title="Download report">
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <p className="mt-2 text-center text-[10px] text-ink-muted">
                    Published {formatDate(sheet.publishedAt)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title="Result details"
        description={detailExam ? `${detailExam.name} · ${formatDate(detailExam.examDate)}` : undefined}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setDetail(null)}>
              Close
            </Button>
            {detail && (
              <Button onClick={() => downloadReport(detail)}>
                <Download className="h-4 w-4" /> Download report
              </Button>
            )}
          </>
        }
      >
        {detail && detailGrade && (
          <div className="space-y-5">
            <div className="flex flex-col gap-4 rounded-xl bg-shell p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-600 text-white">
                  <GraduationCap className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-display text-base font-bold text-ink">{student?.name}</p>
                  <p className="text-xs text-ink-muted">
                    {student?.id} · <span className="font-mono">{detail.registerNumber}</span>
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {student?.department} · {student?.classYear}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-5">
                <div className="text-center">
                  <p className="font-display text-2xl font-extrabold text-ink">
                    {detail.aiMarks}/{detail.maxMarks}
                  </p>
                  <p className="text-[11px] text-ink-muted">Total marks</p>
                </div>
                <div className="text-center">
                  <p className="font-display text-2xl font-extrabold text-ink">{detail.percentage}%</p>
                  <p className="text-[11px] text-ink-muted">Percentage</p>
                </div>
                <Badge tone={detailGrade.tone} className="text-base">
                  {detailGrade.grade}
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Subject</p>
                <p className="text-sm font-semibold text-ink">{detailExam?.subject}</p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Published on</p>
                <p className="text-sm font-semibold text-ink">{formatDateTime(detail.publishedAt)}</p>
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Questions</p>
                <p className="text-sm font-semibold text-ink">{detail.questions.length} evaluated</p>
              </div>
            </div>

            {detail.staffComment && (
              <div className="flex gap-3 rounded-xl border border-primary-100 bg-primary-50/50 p-3">
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-primary-700">
                    Staff comment
                  </p>
                  <p className="text-xs leading-relaxed text-ink-soft">{detail.staffComment}</p>
                </div>
              </div>
            )}

            <div>
              <h3 className="font-display text-sm font-bold text-ink">Question-wise feedback</h3>
              <div className="mt-2 space-y-2.5">
                {detail.questions.map((q) => {
                  const ratio = q.maxMarks ? q.awardedMarks / q.maxMarks : 0;
                  const good = ratio >= 0.6;
                  return (
                    <div key={q.id} className="rounded-xl border border-slate-100">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-3 py-2">
                        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                          <span className="flex h-5 w-5 items-center justify-center rounded bg-primary-600 text-[10px] font-bold text-white">
                            {q.id}
                          </span>
                          Question {q.id}
                        </span>
                        <div className="flex items-center gap-2">
                          {good ? (
                            <Badge tone="mint" className="gap-1">
                              <CheckCircle2 className="h-3 w-3" /> Good
                            </Badge>
                          ) : (
                            <Badge tone="rose" className="gap-1">
                              <XCircle className="h-3 w-3" /> Improve
                            </Badge>
                          )}
                          <span className="text-xs font-bold text-ink">
                            {q.awardedMarks}/{q.maxMarks}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2 p-3">
                        <p className="text-xs font-medium text-ink">{q.question}</p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="rounded-lg bg-sky-50/60 p-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-sky-700">Your answer</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">{q.studentAnswer}</p>
                          </div>
                          <div className="rounded-lg bg-mint-50/60 p-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-mint-700">Expected answer</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">{q.expectedAnswer}</p>
                          </div>
                        </div>
                        <div className="rounded-lg bg-primary-50/40 p-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-primary-700">AI feedback</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">{q.aiFeedback}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">
                Areas for improvement
              </p>
              {weak.length === 0 ? (
                <p className="mt-1 text-xs text-ink-soft">
                  Excellent work — you scored above 60% on every question.
                </p>
              ) : (
                <ul className="mt-1 space-y-1 text-xs text-ink-soft">
                  {weak.map((q) => (
                    <li key={q.id} className="flex gap-1.5">
                      <span className="font-semibold text-amber-700">Q{q.id}:</span>
                      {q.question}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
