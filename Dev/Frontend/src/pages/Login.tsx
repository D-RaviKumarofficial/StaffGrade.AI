import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  ShieldCheck,
  BookOpenCheck,
  GraduationCap,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Lock
} from "lucide-react";
import { useApp } from "../store/AppContext";
import { Brand, BrandMark } from "../components/Brand";
import { Button, Field, Input } from "../components/ui/primitives";
import { homePath } from "../lib/routes";
import { cn } from "../lib/utils";
import type { Role } from "../types";

const roleOptions: { value: Role; label: string; icon: typeof ShieldCheck; hint: string }[] = [
  { value: "admin", label: "Admin", icon: ShieldCheck, hint: "Manage students & staff" },
  { value: "staff", label: "Staff", icon: BookOpenCheck, hint: "Evaluate & publish" },
  { value: "student", label: "Student", icon: GraduationCap, hint: "View results" }
];

const features = [
  "AI-assisted answer sheet evaluation",
  "Question-wise marks, feedback & rubrics",
  "Role-based dashboards for every user",
  "Publish verified results in one click"
];

export default function LoginPage() {
  const { currentUser, login, accounts, pushToast } = useApp();
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("staff");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (currentUser) {
    return <Navigate to={homePath(currentUser.role)} replace />;
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your email and password to continue.");
      return;
    }
    setLoading(true);
    window.setTimeout(() => {
      const result = login(email, password, role);
      setLoading(false);
      if (!result.ok) {
        setError(result.error ?? "Unable to sign in.");
        return;
      }
      pushToast({
        title: "Welcome back",
        description: `Signed in to the ${role} workspace.`,
        variant: "success"
      });
      navigate(homePath(role));
    }, 450);
  };

  const quickFill = (accountEmail: string) => {
    const account = accounts.find((a) => a.email === accountEmail);
    if (!account) return;
    setEmail(account.email);
    setPassword(account.password);
    setRole(account.role);
    setError("");
  };

  return (
    <div className="min-h-screen bg-shell lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-primary-800 px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              "radial-gradient(circle at 20% 15%, rgba(63,223,160,0.35), transparent 45%), radial-gradient(circle at 85% 80%, rgba(0,128,128,0.9), transparent 55%)"
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <BrandMark className="h-11 w-11" />
            <div>
              <p className="font-display text-xl font-extrabold tracking-tight">
                StaffGrade<span className="text-mint-300">.AI</span>
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-200">
                Smart Evaluation Platform
              </p>
            </div>
          </div>

          <div className="mt-16 max-w-md">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-mint-200 ring-1 ring-white/20">
              <Sparkles className="h-3.5 w-3.5" /> AI-powered academic evaluation
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight">
              Grade smarter.
              <br />
              Publish results faster.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-primary-100">
              StaffGrade.AI evaluates bulk answer sheets against your answer key and rubric,
              then gives staff full control to review, adjust and publish.
            </p>
            <ul className="mt-8 space-y-3">
              {features.map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-sm text-primary-50">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-mint-300" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative mt-10 grid grid-cols-3 gap-3">
          {[
            { value: "12k+", label: "Sheets evaluated" },
            { value: "98%", label: "Review accuracy" },
            { value: "6x", label: "Faster grading" }
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur"
            >
              <p className="font-display text-2xl font-extrabold text-white">{stat.value}</p>
              <p className="text-[11px] font-medium text-primary-200">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex min-h-screen flex-col justify-center px-4 py-10 sm:px-8 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Brand />
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
            Sign in to your workspace
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Choose your role, then use a demo account or your credentials.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2">
            {roleOptions.map((option) => {
              const active = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setRole(option.value);
                    setError("");
                  }}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center transition",
                    active
                      ? "border-primary-600 bg-primary-50 text-primary-700 shadow-sm"
                      : "border-slate-200 bg-white text-ink-soft hover:border-primary-200"
                  )}
                >
                  <option.icon className={cn("h-5 w-5", active && "text-primary-600")} />
                  <span className="text-xs font-bold">{option.label}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <Field label="Email address" htmlFor="email" required>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="you@staffgrade.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>

            <Field label="Password" htmlFor="password" required>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? (
                "Signing in…"
              ) : (
                <>
                  Sign in as {roleOptions.find((r) => r.value === role)?.label}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-7 rounded-xl border border-primary-100 bg-white p-4 shadow-card">
            <div className="mb-2 flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-primary-600" />
              <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                Demo accounts
              </p>
            </div>
            <div className="space-y-1.5">
              {accounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => quickFill(account.email)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-primary-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">{account.name}</p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {account.email} · {account.password}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-primary-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-700">
                    {account.role}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 px-1 text-[11px] leading-relaxed text-ink-muted">
              Click an account to auto-fill the credentials, then sign in.
            </p>
          </div>

          <p className="mt-6 text-center text-[11px] text-ink-muted">
            Mock environment · No real student data is processed.
          </p>
        </div>
      </div>
    </div>
  );
}
