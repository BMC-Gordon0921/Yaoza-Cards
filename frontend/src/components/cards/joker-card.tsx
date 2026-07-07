import { cn } from "@/lib/utils";

interface JokerCardProps {
  suit: string; // "小王" or "大王"
  size?: "sm" | "md" | "lg";
}

export function JokerCard({ suit, size = "md" }: JokerCardProps) {
  const isBig = suit === "大王";
  const label = isBig ? "大" : "小";

  const sizeClasses = {
    sm: "w-8 h-12",
    md: "w-14 h-20",
    lg: "w-20 h-28",
  };

  const textSizes = {
    sm: "text-[8px]",
    md: "text-xs",
    lg: "text-sm",
  };

  return (
    <div
      className={cn(
        sizeClasses[size],
        "rounded-md border-2 shadow-sm flex flex-col items-center justify-center select-none",
        isBig
          ? "border-red-500 bg-gradient-to-br from-red-50 to-amber-50 dark:from-red-950 dark:to-amber-950"
          : "border-amber-500 bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-amber-950 dark:to-yellow-950"
      )}
    >
      <span className={cn("text-red-600 font-bold", textSizes[size])}>{label}</span>
      <span className={cn("text-red-600 font-bold", size === "sm" ? "text-xs" : "text-lg")}>王</span>
    </div>
  );
}
