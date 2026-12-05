import { cn } from "../lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src="/staffgrade-logo.png"
      alt="StaffGrade.AI"
      className={cn("h-9 w-auto object-contain", className)}
    />
  );
}

export function Brand({
  className,
  markClassName
}: {
  className?: string;
  markClassName?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center", className)}>
      <BrandMark className={markClassName} />
    </div>
  );
}
