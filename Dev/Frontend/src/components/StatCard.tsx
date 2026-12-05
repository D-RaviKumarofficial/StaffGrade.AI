import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "../lib/utils";
import { Card } from "./ui/primitives";

const tones = {
  primary: "bg-primary-50 text-primary-600",
  mint: "bg-mint-50 text-mint-600",
  amber: "bg-amber-50 text-amber-600",
  sky: "bg-sky-50 text-sky-600",
  rose: "bg-rose-50 text-rose-600",
  violet: "bg-violet-50 text-violet-600"
} as const;

export type StatTone = keyof typeof tones;

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
  trend,
  sublabel
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: StatTone;
  trend?: { value: string; up?: boolean };
  sublabel?: string;
}) {
  return (
    <Card className="p-4 transition hover:shadow-pop">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-ink-muted">{label}</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-ink">
            {value}
          </p>
        </div>
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      {(trend || sublabel) && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          {trend && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-semibold",
                trend.up === false ? "text-rose-600" : "text-mint-600"
              )}
            >
              {trend.up === false ? (
                <ArrowDownRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowUpRight className="h-3.5 w-3.5" />
              )}
              {trend.value}
            </span>
          )}
          {sublabel && <span className="text-ink-muted">{sublabel}</span>}
        </div>
      )}
    </Card>
  );
}
