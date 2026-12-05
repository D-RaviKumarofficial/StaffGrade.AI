import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Send,
  Save,
  Sparkles,
  CheckCircle2,
  XCircle,
  User,
  FileText,
  AlertTriangle,
  Lock,
  MessageSquare
} from "lucide-react";
import { useApp } from "../../store/AppContext";
import { getStaffScope } from "../../lib/scope";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ProgressBar,
  StatusBadge,
  Textarea
} from "../../components/ui/primitives";
import { ConfirmDialog, Modal } from "../../components/ui/Modal";
import { AnswerSheetPreview } from "../../components/AnswerSheetPreview";
import type { QuestionEvaluation } from "../../types";
import { clamp, cn, formatDate, gradeFor } from "../../lib/utils";

export default function PaperReview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, currentUser, simulateEvaluation, updateSheetMarks, approveSheet, publishSheet, pushToast } = useApp();
  const scope = useMemo(() => getStaffScope(data, currentUser?.linkedId), [data, currentUser]);
  const sheet = scope.answerSheets.find((s) => s.id === id);
  const exam = data.examinations.find((e) => e.id === sheet?.examId);

  const [questions, setQuestions] = useState<QuestionEvaluation[]>(sheet?.questions ?? []);
  const [comment, setComment] = useState(sheet?.staffComment ?? "");
  const [dirty, setDirty] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (sheet) {
      setQuestions(sheet.questions);
      setComment(sheet.staffComment);
      setDirty(false);
    }
  }, [sheet?.id, sheet?.status]);

  if (!sheet) {
    return (
      <div className="space-y-4">
        <Link to="/staff/reviews" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700">
          <ArrowLeft className="h-4 w-4" /> Back to reviews
        </Link>
        <Card>
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="Answer sheet not found"
            description="This paper may belong to another staff member or has been deleted."
            action={
              <Button size="sm" onClick={() => navigate("/staff/reviews")}>
                Return to review list
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const readOnly = sheet.status === "Published";
  const evaluated = questions.length > 0;
  const currentMarks = questions.reduce((sum, q) => sum + q.awardedMarks, 0);
  const currentMax = questions.reduce((sum, q) => sum + q.maxMarks, 0);
  const percentage = currentMax ? Math.round((currentMarks / currentMax) * 100) : 0;
  const grade = gradeFor(percentage);

  const markDirty = () => setDirty(true);

  const setMarks = (qid: number, value: number) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === qid ? { ...q, awardedMarks: clamp(value, 0, q.maxMarks) } : q
      )
    );
    markDirty();
  };

  const setFeedback = (qid: number, value: string) => {
    setQuestions((prev) => prev.map((q) => (q.id === qid ? { ...q, aiFeedback: value } : q)));
    markDirty();
  };

  const save = (silent = false) => {
    updateSheetMarks(sheet.id, questions, comment);
    setDirty(false);
    if (!silent) {
      pushToast({
        title: "Review saved",
        description: "Marks and feedback were updated for this answer sheet.",
        variant: "success"
      });
    }
  };

  const doApprove = () => {
    updateSheetMarks(sheet.id, questions, comment);
    approveSheet(sheet.id);
    setDirty(false);
    pushToast({
      title: "Result approved",
      description: "The result is ready to publish to the student.",
      variant: "success"
    });
  };

  const doPublish = () => {
    updateSheetMarks(sheet.id, questions, comment);
    approveSheet(sheet.id);
    publishSheet(sheet.id);
    setDirty(false);
    pushToast({
      title: "Result published",
      description: `${sheet.studentName} can now view this result.`,
      variant: "success"
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/staff/reviews" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700">
          <ArrowLeft className="h-4 w-4" /> Back to evaluation review
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={sheet.status} />
          {sheet.status === "Published" && (
            <Badge tone="mint" className="gap-1">
              <Lock className="h-3 w-3" /> Read only
            </Badge>
          )}
        </div>
      </div>

      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <Avatar name={sheet.studentName} className="h-12 w-12 text-sm" />
            <div>
              <h1 className="font-display text-xl font-bold text-ink">{sheet.studentName}</h1>
              <p className="text-xs text-ink-muted">
                <span className="font-mono">{sheet.registerNumber}</span> · {exam?.name}
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Badge tone="primary">{exam?.subject}</Badge>
                <Badge tone="slate">{exam?.gradeLevel}</Badge>
                <Badge tone="slate">Exam {formatDate(exam?.examDate)}</Badge>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setPreviewOpen(true)}>
              <FileText className="h-4 w-4" /> View answer sheet
            </Button>
            {sheet.status !== "Published" && (
              <Button variant="outline" onClick={() => save()} disabled={!evaluated || !dirty}>
                <Save className="h-4 w-4" /> Save review
              </Button>
            )}
            {(sheet.status === "Pending Staff Review" || sheet.status === "AI Evaluated") && (
              <Button onClick={() => setApproveOpen(true)} disabled={!evaluated}>
                <BadgeCheck className="h-4 w-4" /> Approve result
              </Button>
            )}
            {(sheet.status === "Approved" || sheet.status === "Pending Staff Review" || sheet.status === "AI Evaluated") && (
              <Button variant="mint" onClick={() => setPublishOpen(true)} disabled={!evaluated}>
                <Send className="h-4 w-4" /> Publish result
              </Button>
            )}
          </div>
        </div>
      </Card>

      {!evaluated ? (
        <Card>
          <EmptyState
            icon={sheet.status === "Validation Failed" ? <AlertTriangle className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
            title={
              sheet.status === "Validation Failed"
                ? "Document validation failed"
                : sheet.status === "Validating"
                  ? "Validating answer sheet…"
                  : "This paper has not been evaluated"
            }
            description={
              sheet.status === "Validation Failed"
                ? sheet.validationNote || "Student details could not be matched to the roster."
                : "Run the AI evaluation to compare answers against the answer key and rubric."
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  onClick={() => simulateEvaluation(sheet.id)}
                  disabled={sheet.status === "Validating"}
                >
                  <Sparkles className="h-4 w-4" />
                  {sheet.status === "Validation Failed" ? "Retry validation" : "Run AI evaluation"}
                </Button>
                <Link to="/staff/upload">
                  <Button variant="outline">Back to upload</Button>
                </Link>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink">Question-wise evaluation</h2>
              <Badge tone="slate">{questions.length} questions</Badge>
            </div>

            {questions.map((q) => {
              const ratio = q.maxMarks ? q.awardedMarks / q.maxMarks : 0;
              return (
                <Card key={q.id} className="overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-600 text-[11px] font-bold text-white">
                        Q{q.id}
                      </span>
                      <p className="text-sm font-semibold text-ink">Question {q.id}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-ink-muted">Marks awarded</span>
                      {readOnly ? (
                        <span className="text-sm font-bold text-ink">
                          {q.awardedMarks} / {q.maxMarks}
                        </span>
                      ) : (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={q.maxMarks}
                            value={q.awardedMarks}
                            onChange={(e) => setMarks(q.id, Number(e.target.value))}
                            className="h-8 w-16 rounded-lg border border-slate-200 px-2 text-center text-sm font-semibold text-ink focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                          />
                          <span className="text-xs font-medium text-ink-muted">/ {q.maxMarks}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 p-4">
                    <p className="text-sm font-medium text-ink">{q.question}</p>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="rounded-lg border border-sky-100 bg-sky-50/50 p-3">
                        <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-sky-700">
                          <User className="h-3.5 w-3.5" /> Student answer
                        </p>
                        <p className="text-xs leading-relaxed text-ink-soft">{q.studentAnswer}</p>
                      </div>
                      <div className="rounded-lg border border-mint-100 bg-mint-50/50 p-3">
                        <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-mint-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Expected answer
                        </p>
                        <p className="text-xs leading-relaxed text-ink-soft">{q.expectedAnswer}</p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-primary-100 bg-primary-50/40 p-3">
                      <div className="mb-1 flex items-center justify-between">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary-700">
                          <Sparkles className="h-3.5 w-3.5" /> AI feedback
                        </p>
                        <span className={cn("text-[11px] font-semibold", ratio >= 0.7 ? "text-mint-600" : ratio >= 0.4 ? "text-amber-600" : "text-rose-600")}>
                          {Math.round(ratio * 100)}% of marks
                        </span>
                      </div>
                      {readOnly ? (
                        <p className="text-xs leading-relaxed text-ink-soft">{q.aiFeedback}</p>
                      ) : (
                        <Textarea
                          value={q.aiFeedback}
                          onChange={(e) => setFeedback(q.id, e.target.value)}
                          className="min-h-[64px] border-0 bg-white/70 text-xs"
                        />
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="space-y-4">
            <Card className="p-5">
              <h2 className="font-display text-base font-bold text-ink">Marks summary</h2>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="font-display text-3xl font-extrabold tracking-tight text-ink">
                    {currentMarks}
                    <span className="text-lg font-semibold text-ink-muted"> / {currentMax}</span>
                  </p>
                  <p className="text-xs text-ink-muted">Total awarded marks</p>
                </div>
                <div className="text-right">
                  <Badge tone={grade.tone} className="text-sm">{grade.grade}</Badge>
                  <p className="mt-1 text-xs font-semibold text-ink">{percentage}%</p>
                </div>
              </div>
              <ProgressBar value={percentage} tone={percentage >= 70 ? "mint" : percentage >= 50 ? "primary" : "rose"} className="mt-3" />
              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-shell px-3 py-2">
                  <span className="text-ink-soft">AI-generated marks</span>
                  <span className="font-bold text-ink">{sheet.aiMarks} / {sheet.maxMarks}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-shell px-3 py-2">
                  <span className="text-ink-soft">Current review marks</span>
                  <span className="font-bold text-primary-700">{currentMarks} / {currentMax}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-shell px-3 py-2">
                  <span className="text-ink-soft">Correct answers</span>
                  <span className="flex items-center gap-1 font-bold text-ink">
                    <CheckCircle2 className="h-3.5 w-3.5 text-mint-500" />
                    {questions.filter((q) => q.awardedMarks / q.maxMarks >= 0.6).length}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-shell px-3 py-2">
                  <span className="text-ink-soft">Needs improvement</span>
                  <span className="flex items-center gap-1 font-bold text-ink">
                    <XCircle className="h-3.5 w-3.5 text-rose-500" />
                    {questions.filter((q) => q.awardedMarks / q.maxMarks < 0.6).length}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-primary-600" />
                <h2 className="font-display text-base font-bold text-ink">Staff comments</h2>
              </div>
              <p className="mt-1 text-xs text-ink-muted">Visible to the student with the published result.</p>
              {readOnly ? (
                <p className="mt-3 rounded-lg bg-shell p-3 text-xs leading-relaxed text-ink-soft">
                  {comment || "No comments added."}
                </p>
              ) : (
                <Textarea
                  value={comment}
                  onChange={(e) => {
                    setComment(e.target.value);
                    markDirty();
                  }}
                  placeholder="Add feedback about the evaluation, e.g. marks adjusted after manual review…"
                  className="mt-3 text-xs"
                />
              )}
            </Card>

            <Card className="bg-primary-600 p-5 text-white">
              <h2 className="font-display text-base font-bold">Review checklist</h2>
              <ul className="mt-3 space-y-2 text-xs text-primary-50">
                {[
                  "Verify student identity and register number",
                  "Compare each answer with the answer key",
                  "Confirm marks against the marking rubric",
                  "Add staff comments where useful",
                  "Approve, then publish to release the result"
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-300" />
                    {item}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        onConfirm={doApprove}
        title="Approve this result?"
        message={`This confirms the review marks (${currentMarks}/${currentMax}) for ${sheet.studentName}. You can still publish it afterwards.`}
        confirmLabel="Approve result"
        tone="primary"
      />

      <ConfirmDialog
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        onConfirm={doPublish}
        title="Publish this result?"
        message={`Publishing makes this result immediately visible to ${sheet.studentName}. Make sure all marks and feedback are final.`}
        confirmLabel="Publish result"
        tone="primary"
      />

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Answer sheet (PDF)"
        description={`${exam?.name ?? "Examination"} · ${sheet.registerNumber}`}
        size="xl"
        footer={
          <Button variant="outline" onClick={() => setPreviewOpen(false)}>
            Close
          </Button>
        }
      >
        <AnswerSheetPreview sheet={sheet} exam={exam} />
      </Modal>
    </div>
  );
}
