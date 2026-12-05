import { cn } from "../lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={cn("h-9 w-9", className)} aria-hidden>
      <rect width="64" height="64" rx="16" fill="#008080" />
      <path d="M32 14l14 7-14 7-14-7 14-7z" fill="#3FDFA0" />
      <path
        d="M20 28v9c0 4 6 8 12 8s12-4 12-8v-9l-12 6-12-6z"
        fill="#ffffff"
        opacity="0.94"
      />
      <path d="M46 23v12" stroke="#3FDFA0" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({
  className,
  markClassName,
  compact = false
}: {
  className?: string;
  markClassName?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <BrandMark className={markClassName} />
      {!compact && (
        <div className="leading-tight">
          <p className="font-display text-[17px] font-extrabold tracking-tight text-ink">
            StaffGrade<span className="text-primary-600">.AI</span>
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            Smart Evaluation
          </p>
        </div>
      )}
    </div>
  );
}
