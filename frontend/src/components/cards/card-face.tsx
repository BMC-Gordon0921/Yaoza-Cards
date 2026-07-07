import type { Card } from "@/types/game";
import { isJoker, isSpecialCard } from "@/lib/card-utils";
import { SuitSymbol } from "./suit-symbol";
import { JokerCard } from "./joker-card";
import { SpecialCardFace } from "./special-card";
import { cn } from "@/lib/utils";

interface CardFaceProps {
  card: Card;
  size?: "sm" | "md" | "lg";
}

export function CardFace({ card, size = "md" }: CardFaceProps) {
  if (isSpecialCard(card)) {
    return <SpecialCardFace card={card} size={size} />;
  }

  if (isJoker(card)) {
    return <JokerCard suit={card.suit} size={size} />;
  }

  // Standard card
  const sizeClasses = {
    sm: "w-8 h-12",
    md: "w-14 h-20",
    lg: "w-20 h-28",
  };

  const rankSizes = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-lg",
  };

  return (
    <div
      className={cn(
        sizeClasses[size],
        "rounded-md border bg-white dark:bg-slate-800 shadow-sm flex flex-col items-center justify-center relative select-none"
      )}
    >
      {/* Top left */}
      <div className="absolute top-0.5 left-1 flex flex-col items-center leading-none">
        <span className={cn("font-bold", rankSizes[size])}>{card.rank}</span>
        <SuitSymbol suit={card.suit} size="sm" />
      </div>

      {/* Center */}
      <SuitSymbol suit={card.suit} size={size === "sm" ? "sm" : "lg"} />

      {/* Bottom right (inverted) */}
      <div className="absolute bottom-0.5 right-1 flex flex-col items-center leading-none rotate-180">
        <span className={cn("font-bold", rankSizes[size])}>{card.rank}</span>
        <SuitSymbol suit={card.suit} size="sm" />
      </div>
    </div>
  );
}
