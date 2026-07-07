"use client";

import { useGameStore } from "@/stores/game-store";

export function ConnectionStatus() {
  const status = useGameStore((s) => s.connectionStatus);

  const colors = {
    connected: "bg-green-500",
    connecting: "bg-yellow-500",
    disconnected: "bg-red-500",
  };

  const labels = {
    connected: "已连接",
    connecting: "连接中...",
    disconnected: "未连接",
  };

  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={`h-2 w-2 rounded-full ${colors[status]}`} />
      <span className="hidden sm:inline">{labels[status]}</span>
    </div>
  );
}
