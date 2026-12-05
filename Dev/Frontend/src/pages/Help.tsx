import { useState } from "react";
import {
  KeyRound,
  MousePointerClick,
  LayoutDashboard,
  UploadCloud,
  ClipboardCheck,
  Award,
  ChevronDown
} from "lucide-react";
import { useApp } from "../store/AppContext";
import { Badge, Card, PageHeader } from "../components/ui/primitives";
import { cn } from "../lib/utils";

const faqs = [
  {
    q: "How do I try the different dashboards?",
    a: "Sign out and use the demo accounts on the login screen. Each role opens a dedicated workspace: Admin for management, Staff for evaluation, Student for results."
  },
  {
    q: "Is any data sent to a real AI service?",
    a: "No. This is a fully frontend demo. AI evaluation is simulated with realistic mock data and results are stored in your browser's local storage."
  },
  {
    q: "How do I reset the demo?",
    a: "Open the profile menu in the top-right corner and choose 'Reset demo data'. This restores the original students, staff, examinations and answer sheets."
  },
  {
    q: "How does result publishing work?",
    a: "Staff review AI marks, adjust them if needed, approve the result, then publish. Only published results are visible to students."
  }
];

const roleGuides = [
  { role: "Admin", icon: LayoutDashboard, steps: ["Review KPIs and charts", "Manage students", "Manage staff and allocations"] },
  { role: "Staff", icon: UploadCloud, steps: ["Create examinations", "Bulk upload answer sheets", "Run AI evaluation & review"] },
  { role: "Student", icon: Award, steps: ["Open your overview", "View published results", "Review question-wise feedback"] }
];

export default function HelpPage() {
  const { accounts } = useApp();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Help & shortcuts"
        description="Everything you need to explore the StaffGrade.AI demo quickly."
        actions={<Badge tone="primary">Demo environment</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary-600" />
            <h2 className="font-display text-base font-bold text-ink">Demo credentials</h2>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Use these accounts on the login screen. The role selector must match the account role.
          </p>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-ink-muted">
                  <th className="px-3 py-2 font-semibold">Role</th>
                  <th className="px-3 py-2 font-semibold">Email</th>
                  <th className="px-3 py-2 font-semibold">Password</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {accounts.map((account) => (
                  <tr key={account.email}>
                    <td className="px-3 py-2.5">
                      <Badge tone="primary">{account.role}</Badge>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-ink">{account.email}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-ink-soft">{account.password}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <MousePointerClick className="h-4 w-4 text-primary-600" />
            <h2 className="font-display text-base font-bold text-ink">Role guides</h2>
          </div>
          <div className="mt-3 space-y-3">
            {roleGuides.map((guide) => (
              <div key={guide.role} className="rounded-lg border border-slate-100 p-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                    <guide.icon className="h-3.5 w-3.5" />
                  </span>
                  <p className="text-sm font-bold text-ink">{guide.role}</p>
                </div>
                <ol className="mt-2 list-inside list-decimal space-y-0.5 text-[11px] text-ink-muted">
                  {guide.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-primary-600" />
          <h2 className="font-display text-base font-bold text-ink">Frequently asked questions</h2>
        </div>
        <div className="mt-3 divide-y divide-slate-100">
          {faqs.map((faq, index) => (
            <div key={faq.q}>
              <button
                onClick={() => setOpen(open === index ? null : index)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left"
              >
                <span className="text-sm font-semibold text-ink">{faq.q}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-ink-muted transition-transform",
                    open === index && "rotate-180"
                  )}
                />
              </button>
              {open === index && (
                <p className="pb-3 text-xs leading-relaxed text-ink-muted">{faq.a}</p>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
