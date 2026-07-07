import { SUIT_SYMBOLS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SuitSymbolProps {
  suit: string;
  size?: "sm" | "md" | "lg";
}

export function SuitSymbol({ suit, size = "md" }: SuitSymbolProps) {
  const info = SUIT_SYMBOLS[suit] ?? { symbol: "?", color: "text-gray-500" };
  const sizeClasses = {
    sm: "text-xs",
    md: "text-base",
    lg: "text-2xl",
  };

  return (
    <span className={cn(info.color, sizeClasses[size])} aria-label={suit}>
      {info.symbol}
    </span>
  );
}
