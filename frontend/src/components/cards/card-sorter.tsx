"use client";

import { Button } from "@/components/ui/button";
import { ArrowUpDown, ArrowDownUp } from "lucide-react";

interface CardSorterProps {
  sortMode: "rank" | "suit";
  onSortModeChange: (mode: "rank" | "suit") => void;
}

export function CardSorter({ sortMode, onSortModeChange }: CardSorterProps) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant={sortMode === "rank" ? "secondary" : "ghost"}
        size="xs"
        onClick={() => onSortModeChange("rank")}
        className="text-xs h-6 gap-1"
      >
        <ArrowUpDown className="h-3 w-3" />
        按点数
      </Button>
      <Button
        variant={sortMode === "suit" ? "secondary" : "ghost"}
        size="xs"
        onClick={() => onSortModeChange("suit")}
        className="text-xs h-6 gap-1"
      >
        <ArrowDownUp className="h-3 w-3" />
        按花色
      </Button>
    </div>
  );
}
