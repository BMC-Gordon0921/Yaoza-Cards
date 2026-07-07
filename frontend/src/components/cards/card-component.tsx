"use client";

import type { Card } from "@/types/game";
import { CardFace } from "./card-face";
import { CardBack } from "./card-back";
import { cn } from "@/lib/utils";

interface CardComponentProps {
  card?: Card;
  selected?: boolean;
  faceDown?: boolean;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  count?: number; // For showing card count (when faceDown without card)
  onClick?: () => void;
  className?: string;
}

export function CardComponent({
  card,
  selected = false,
  faceDown = false,
  size = "md",
  disabled = false,
  count,
  onClick,
  className,
}: CardComponentProps) {
  const isClickable = !!onClick && !disabled;

  return (
    <button
      type="button"
      onClick={isClickable ? onClick : undefined}
      disabled={disabled}
      className={cn(
        "relative transition-all duration-150 select-none",
        selected && "translate-y-[-8px] ring-2 ring-blue-500 rounded-md",
        isClickable && "cursor-pointer hover:translate-y-[-4px]",
        disabled && "opacity-50 cursor-not-allowed",
        !card && !faceDown && "opacity-0 pointer-events-none",
        className
      )}
    >
      {faceDown ? (
        <div className="relative">
          <CardBack size={size} />
          {count !== undefined && count > 1 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold">
              {count}
            </span>
          )}
        </div>
      ) : card ? (
        <CardFace card={card} size={size} />
      ) : (
        <div className={cn(
          size === "sm" ? "w-8 h-12" : size === "lg" ? "w-20 h-28" : "w-14 h-20",
          "rounded-md border border-dashed border-muted-foreground/30"
        )} />
      )}
    </button>
  );
}
