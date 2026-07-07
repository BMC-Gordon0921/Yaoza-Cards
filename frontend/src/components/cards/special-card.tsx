import type { Card } from "@/types/game";
import { getSpecialCardName } from "@/lib/special-card-defs";
import { cn } from "@/lib/utils";

interface SpecialCardFaceProps {
  card: Card;
  size?: "sm" | "md" | "lg";
}

export function SpecialCardFace({ card, size = "md" }: SpecialCardFaceProps) {
  const name = getSpecialCardName(card.special_id ?? "");
  const id = card.special_id ?? "??";

  const sizeClasses = {
    sm: "w-8 h-12",
    md: "w-14 h-20",
    lg: "w-20 h-28",
  };

  const textSizes = {
    sm: "text-[7px]",
    md: "text-[9px]",
    lg: "text-xs",
  };

  return (
    <div
      className={cn(
        sizeClasses[size],
        "rounded-md border-2 border-blue-400 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 shadow-sm",
        "flex flex-col items-center justify-center select-none px-0.5"
      )}
    >
      <span className="text-blue-600 font-bold text-xs">★</span>
      <span className={cn("text-blue-700 dark:text-blue-300 font-bold text-center leading-tight", textSizes[size])}>
        {id}
      </span>
      {size !== "sm" && (
        <span className={cn("text-blue-500 dark:text-blue-400 text-center leading-tight mt-0.5", textSizes[size])}>
          {name}
        </span>
      )}
    </div>
  );
}
