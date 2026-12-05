import { CheckCircle2, Info, XCircle, X } from "lucide-react";
import { useApp } from "../store/AppContext";
import { cn } from "../lib/utils";

const variants = {
  success: {
    icon: CheckCircle2,
    ring: "border-mint-200",
    iconClass: "text-mint-600",
    bar: "bg-mint-500"
  },
  error: {
    icon: XCircle,
    ring: "border-rose-200",
    iconClass: "text-rose-600",
    bar: "bg-rose-500"
  },
  info: {
    icon: Info,
    ring: "border-primary-200",
    iconClass: "text-primary-600",
    bar: "bg-primary-500"
  }
};

export function Toaster() {
  const { toasts, dismissToast } = useApp();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      {toasts.map((toast) => {
        const config = variants[toast.variant];
        const Icon = config.icon;
        return (
          <div
            key={toast.id}
            className={cn(
              "pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-xl border bg-white px-4 py-3 shadow-pop animate-fade-in",
              config.ring
            )}
          >
            <span className={cn("absolute inset-y-0 left-0 w-1", config.bar)} />
            <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", config.iconClass)} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-ink-muted transition hover:text-ink"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
