import { cn } from "@/lib/utils";

interface CardBackProps {
  size?: "sm" | "md" | "lg";
}

export function CardBack({ size = "md" }: CardBackProps) {
  const sizeClasses = {
    sm: "w-8 h-12",
    md: "w-14 h-20",
    lg: "w-20 h-28",
  };

  return (
    <div
      className={cn(
        sizeClasses[size],
        "rounded-md border-2 border-blue-800 bg-gradient-to-br from-blue-700 to-blue-900 shadow-sm",
        "flex items-center justify-center"
      )}
    >
      <div className="rounded-sm border border-blue-400/30 bg-blue-600/50 w-[80%] h-[85%] flex items-center justify-center">
        <span className="text-blue-300 font-bold text-lg">曜</span>
      </div>
    </div>
  );
}
