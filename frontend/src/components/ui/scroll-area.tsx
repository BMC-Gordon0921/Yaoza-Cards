"use client";

import { cn } from "@/lib/utils";
import { type HTMLAttributes, type CSSProperties } from "react";

interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  maxHeight?: string;
}

function ScrollArea({ className, children, maxHeight = "400px", style, ...props }: ScrollAreaProps) {
  return (
    <div
      className={cn("overflow-y-auto overflow-x-hidden", className)}
      style={{ maxHeight, ...style }}
      {...props}
    >
      {children}
    </div>
  );
}

export { ScrollArea };
