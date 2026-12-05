import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  FileText,
  UploadCloud,
  ClipboardCheck,
  Award,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronDown,
  RotateCcw,
  Settings,
  ShieldCheck,
  BookOpenCheck
} from "lucide-react";
import { useApp } from "../../store/AppContext";
import { homePath } from "../../lib/routes";
import { Brand } from "../Brand";
import { Avatar, Badge, Button } from "../ui/primitives";
import { cn, formatDateTime } from "../../lib/utils";
import type { Role } from "../../types";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const navByRole: Record<Role, NavItem[]> = {
  admin: [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/students", label: "Students", icon: GraduationCap },
    { to: "/admin/staff", label: "Staff", icon: Users }
  ],
  staff: [
    { to: "/staff", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/staff/examinations", label: "Examinations", icon: FileText },
    { to: "/staff/upload", label: "Bulk Upload", icon: UploadCloud },
    { to: "/staff/reviews", label: "Evaluation Review", icon: ClipboardCheck }
  ],
  student: [
    { to: "/student", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/student/results", label: "My Results", icon: Award }
  ]
};

const roleLabel: Record<Role, string> = {
  admin: "Administrator",
  staff: "Staff Member",
  student: "Student"
};

const roleIcon: Record<Role, typeof ShieldCheck> = {
  admin: ShieldCheck,
  staff: BookOpenCheck,
  student: GraduationCap
};

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { currentUser, logout } = useApp();
  if (!currentUser) return null;
  const items = navByRole[currentUser.role];
  const RoleIcon = roleIcon[currentUser.role];

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-24 items-center px-5">
        <Brand markClassName="h-14" />
      </div>
      <div className="mx-4 mb-4 rounded-xl border border-primary-100 bg-primary-50/60 p-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-primary-600 shadow-sm">
            <RoleIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">{currentUser.name}</p>
            <p className="text-[11px] font-medium text-primary-700">
              {roleLabel[currentUser.role]}
            </p>
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">
          Workspace
        </p>
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors",
                isActive
                  ? "bg-primary-600 text-white shadow-sm"
                  : "text-ink-soft hover:bg-primary-50 hover:text-primary-700"
              )
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-100 p-3">
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-shell px-3 py-2.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-mint-500" />
          </span>
          <p className="text-[11px] font-semibold text-ink-soft">AI Evaluation Engine online</p>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-rose-50 hover:text-rose-600"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Sign out
        </button>
      </div>
    </div>
  );
}

function useNotifications() {
  const { data, currentUser } = useApp();
  if (!currentUser) return [];
  if (currentUser.role === "admin") {
    const pending = data.answerSheets.filter((s) =>
      ["Pending Staff Review", "AI Evaluated", "Validating"].includes(s.status)
    ).length;
    const failed = data.answerSheets.filter((s) => s.status === "Validation Failed").length;
    return [
      {
        id: "n1",
        title: `${pending} papers awaiting evaluation`,
        detail: "AI evaluation pipeline is ready for review.",
        time: "Just now"
      },
      {
        id: "n2",
        title: `${failed} validation issues detected`,
        detail: "Answer sheets need manual student verification.",
        time: "12 min ago"
      },
      {
        id: "n3",
        title: "New staff member onboarded",
        detail: "Ms. Layla Saeed joined Computer Science.",
        time: "2 hrs ago"
      }
    ];
  }
  if (currentUser.role === "staff") {
    const mine = data.answerSheets.filter((s) =>
      data.examinations.some((e) => e.id === s.examId && e.staffId === currentUser.linkedId)
    );
    const pending = mine.filter((s) => s.status === "Pending Staff Review").length;
    const approved = mine.filter((s) => s.status === "Approved").length;
    return [
      {
        id: "n1",
        title: `${pending} papers ready for your review`,
        detail: "AI marks are available to approve or adjust.",
        time: "Just now"
      },
      {
        id: "n2",
        title: `${approved} approved results pending publish`,
        detail: "Publish results so students can view them.",
        time: "25 min ago"
      }
    ];
  }
  const results = data.answerSheets.filter(
    (s) => s.studentId === currentUser.linkedId && s.status === "Published"
  );
  return results.slice(0, 3).map((r) => {
    const exam = data.examinations.find((e) => e.id === r.examId);
    return {
      id: r.id,
      title: `Result published: ${exam?.subject ?? "Examination"}`,
      detail: `You scored ${r.aiMarks}/${r.maxMarks} (${r.percentage}%).`,
      time: formatDateTime(r.publishedAt)
    };
  });
}

export function DashboardLayout() {
  const { currentUser, logout, resetData } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const notifications = useNotifications();
  const bellRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setBellOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-shell">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-primary-100/70 bg-white lg:block">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85%] bg-white shadow-pop animate-fade-in">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-ink-muted hover:bg-slate-100"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-primary-100/70 bg-white/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-ink-soft hover:bg-primary-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-sm text-ink-muted sm:flex">
              <Badge tone="primary" className="gap-1">
                {currentUser.role === "admin"
                  ? "Admin console"
                  : currentUser.role === "staff"
                    ? "Staff workspace"
                    : "Student portal"}
              </Badge>
              <span className="text-xs">Academic Session 2025–26</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="relative" ref={bellRef}>
              <button
                onClick={() => {
                  setBellOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative rounded-lg p-2 text-ink-soft transition hover:bg-primary-50 hover:text-primary-700"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {notifications.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-mint-400 opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-mint-500 ring-2 ring-white" />
                  </span>
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-100 bg-white shadow-pop animate-fade-in">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <p className="text-sm font-bold text-ink">Notifications</p>
                    <Badge tone="mint">{notifications.length} new</Badge>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-ink-muted">
                        You're all caught up.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className="border-b border-slate-50 px-4 py-3 transition last:border-0 hover:bg-shell"
                        >
                          <p className="text-sm font-semibold text-ink">{n.title}</p>
                          <p className="mt-0.5 text-xs text-ink-muted">{n.detail}</p>
                          <p className="mt-1 text-[11px] font-medium text-primary-600">{n.time}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={profileRef}>
              <button
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setBellOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition hover:bg-primary-50"
              >
                <Avatar name={currentUser.name} className="h-9 w-9" tone={currentUser.avatarColor} />
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-bold leading-tight text-ink">{currentUser.name}</p>
                  <p className="text-[11px] leading-tight text-ink-muted">
                    {roleLabel[currentUser.role]}
                  </p>
                </div>
                <ChevronDown className="hidden h-4 w-4 text-ink-muted sm:block" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-slate-100 bg-white shadow-pop animate-fade-in">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="text-sm font-bold text-ink">{currentUser.name}</p>
                    <p className="truncate text-xs text-ink-muted">{currentUser.email}</p>
                    <Badge tone="primary" className="mt-2">
                      {roleLabel[currentUser.role]}
                    </Badge>
                  </div>
                  <div className="p-1.5">
                    <button
                      onClick={() => {
                        resetData();
                        setProfileOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-primary-50 hover:text-primary-700"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Reset demo data
                    </button>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate(`${homePath(currentUser.role)}/help`);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-primary-50 hover:text-primary-700"
                    >
                      <Settings className="h-4 w-4" />
                      Help & shortcuts
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      onClick={logout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="font-display text-6xl font-extrabold text-primary-200">404</span>
      <h1 className="mt-2 font-display text-xl font-bold text-ink">Page not found</h1>
      <p className="mt-1 text-sm text-ink-muted">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Button className="mt-4" onClick={() => navigate(-1)}>
        Go back
      </Button>
    </div>
  );
}
