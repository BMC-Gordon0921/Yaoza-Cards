"use client";

import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { cn } from "@/lib/utils";

function Toggle({ className, children, ...props }: BaseToggle.Props) {
  return (
    <BaseToggle
      className={cn(
        "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors",
        "hover:bg-muted hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        "data-[pressed]:bg-accent data-[pressed]:text-accent-foreground",
        "disabled:pointer-events-none disabled:opacity-50",
        "h-9 px-3 gap-1.5",
        className
      )}
      {...props}
    >
      {children}
    </BaseToggle>
  );
}

export { Toggle };
