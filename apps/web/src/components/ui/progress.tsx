import { cn } from "@/lib/utils";

export function Progress({
  value = 0,
  className,
}: {
  value?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-black/30", className)}>
      <div
        className="h-full rounded-full bg-gold/55 transition-[width] duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
