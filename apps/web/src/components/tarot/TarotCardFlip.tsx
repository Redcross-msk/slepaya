import { cn } from "@/lib/utils";
import type { TarotCard } from "@/types";

export function TarotCardFlip({
  card,
  size = "md",
  className,
}: {
  card: TarotCard;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass =
    size === "lg" ? "w-40 h-60" : size === "sm" ? "w-20 h-30" : "w-28 h-42";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-gold/30 bg-gradient-to-b from-[#3a3238] to-[#241e24] shadow-lg",
        sizeClass,
        className
      )}
      title={card.name}
    >
      <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_30%_20%,rgba(216,188,120,0.25),transparent_55%)]" />
      <div className="relative flex h-full flex-col items-center justify-center gap-2 p-3 text-center">
        <span className="text-gold/70 text-lg">✦</span>
        <p className="font-serif text-sm text-gold-light leading-tight">{card.name}</p>
        <p className="text-[10px] text-cream/60 line-clamp-3">{card.shortMeaning}</p>
      </div>
    </div>
  );
}
