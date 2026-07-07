"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { cn } from "@/lib/utils";

function TooltipProvider({ children, ...props }: BaseTooltip.Provider.Props) {
  return <BaseTooltip.Provider {...props}>{children}</BaseTooltip.Provider>;
}

function Tooltip({ children, ...props }: BaseTooltip.Root.Props) {
  return <BaseTooltip.Root {...props}>{children}</BaseTooltip.Root>;
}

function TooltipTrigger({ children, ...props }: BaseTooltip.Trigger.Props) {
  return <BaseTooltip.Trigger {...props}>{children}</BaseTooltip.Trigger>;
}

function TooltipContent({ className, children, ...props }: BaseTooltip.Positioner.Props & { children: React.ReactNode }) {
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        className={cn(
          "z-50 overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95",
          className
        )}
        {...props}
      >
        <BaseTooltip.Popup className="rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md">
          {children}
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}

export { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent };
