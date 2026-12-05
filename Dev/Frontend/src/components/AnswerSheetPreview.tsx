import { CheckCircle2, FileText, XCircle } from "lucide-react";
import type { AnswerSheet, Examination } from "../types";
import { Badge } from "./ui/primitives";
import { cn, formatDate, formatDateTime, gradeFor } from "../lib/utils";

interface AnswerSheetPreviewProps {
  sheet: AnswerSheet;
  exam?: Examination;
  studentName?: string;
  studentId?: string;
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">{label}</p>
      <p className="mt-0.5 truncate text-xs font-semibold text-ink">{value}</p>
    </div>
  );
}

export function AnswerSheetPreview({ sheet, exam, studentName, studentId }: AnswerSheetPreviewProps) {
  const grade = gradeFor(sheet.percentage);
  const correct = sheet.questions.filter((q) =>
    q.maxMarks ? q.awardedMarks / q.maxMarks >= 0.6 : false
  ).length;
  const incorrect = sheet.questions.length - correct;

  return (
    <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="border-b-2 border-primary-600 px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-display text-lg font-extrabold tracking-tight text-primary-700">
              StaffGrade.AI
            </p>
            <p className="text-xs text-ink-muted">Answer sheet evaluation</p>
          </div>
          <div className="text-right">
            <p className="flex items-center justify-end gap-1.5 text-[11px] font-semibold text-ink-soft">
              <FileText className="h-3.5 w-3.5" />
              {sheet.fileName || "answer-sheet.pdf"}
            </p>
            <p className="text-[11px] text-ink-muted">
              Generated {formatDateTime(new Date().toISOString())}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-3 px-6 py-4 sm:grid-cols-4">
        <Meta label="Student" value={studentName ?? sheet.studentName} />
        <Meta label="Student ID" value={studentId ?? sheet.studentId} />
        <Meta label="Register no." value={sheet.registerNumber} />
        <Meta label="Examination" value={exam?.name ?? "—"} />
        <Meta label="Subject" value={exam?.subject ?? "—"} />
        <Meta label="Exam date" value={formatDate(exam?.examDate)} />
        <Meta label="Published" value={formatDate(sheet.publishedAt)} />
        <Meta label="Grade" value={grade.grade} />
      </div>

      <div className="mx-6 grid grid-cols-3 gap-2 rounded-xl bg-shell px-4 py-3">
        <div>
          <p className="font-display text-base font-extrabold text-ink">
            {sheet.aiMarks}
            <span className="text-xs font-semibold text-ink-muted">/{sheet.maxMarks}</span>
          </p>
          <p className="text-[10px] font-medium text-ink-muted">Total marks</p>
        </div>
        <div>
          <p className="font-display text-base font-extrabold text-ink">{sheet.percentage}%</p>
          <p className="text-[10px] font-medium text-ink-muted">Percentage</p>
        </div>
        <div>
          <p className="font-display text-base font-extrabold text-ink">
            {correct}/{sheet.questions.length}
          </p>
          <p className="text-[10px] font-medium text-ink-muted">Correct answers</p>
        </div>
      </div>

      <div className="px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
            Question-wise marking
          </p>
          <div className="flex items-center gap-3 text-[11px] font-semibold">
            <span className="flex items-center gap-1 text-mint-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> {correct} correct
            </span>
            <span className="flex items-center gap-1 text-rose-600">
              <XCircle className="h-3.5 w-3.5" /> {incorrect} incorrect
            </span>
          </div>
        </div>

        <div className="mt-3 space-y-3">
          {sheet.questions.map((q) => {
            const ratio = q.maxMarks ? q.awardedMarks / q.maxMarks : 0;
            const ok = ratio >= 0.6;
            return (
              <div key={q.id} className="overflow-hidden rounded-lg border border-slate-200">
                <div
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-2 px-3 py-2",
                    ok ? "bg-mint-50/60" : "bg-rose-50/60"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-primary-600 text-[10px] font-bold text-white">
                      {q.id}
                    </span>
                    <span className="text-xs font-semibold text-ink">Question {q.id}</span>
                    {ok ? (
                      <Badge tone="mint" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Correct
                      </Badge>
                    ) : (
                      <Badge tone="rose" className="gap-1">
                        <XCircle className="h-3 w-3" /> Incorrect
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs font-bold text-ink">
                    {q.awardedMarks} / {q.maxMarks}
                  </span>
                </div>
                <div className="space-y-2 px-3 py-2.5">
                  <p className="text-xs font-medium text-ink">{q.question}</p>
                  <p className="rounded-md bg-slate-50 px-2.5 py-2 text-[11px] leading-relaxed text-ink-soft">
                    {q.studentAnswer}
                  </p>
                  {q.aiFeedback && (
                    <p className="text-[11px] leading-relaxed text-ink-muted">
                      <span className="font-semibold text-primary-700">Feedback:</span>{" "}
                      {q.aiFeedback}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {sheet.staffComment && (
        <div className="mx-6 mb-4 rounded-lg border border-primary-100 bg-primary-50/50 px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-primary-700">
            Staff comment
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">{sheet.staffComment}</p>
        </div>
      )}

      <div className="border-t border-slate-200 px-6 py-3 text-center text-[10px] text-ink-muted">
        System-generated evaluation of the uploaded answer sheet.
      </div>
    </div>
  );
}
