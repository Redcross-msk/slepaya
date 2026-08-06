import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function DeckBackButton({
  compact,
  to = "/",
  className,
}: {
  compact?: boolean;
  to?: string;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "inline-flex items-center justify-center rounded-xl border border-gold/25 text-cream/80 hover:border-gold/45 hover:bg-white/5 transition-colors",
        compact ? "h-8 w-8" : "h-10 gap-2 px-3 text-sm",
        className
      )}
      aria-label="Назад"
    >
      <ArrowLeft className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      {!compact && <span>Назад</span>}
    </Link>
  );
}
