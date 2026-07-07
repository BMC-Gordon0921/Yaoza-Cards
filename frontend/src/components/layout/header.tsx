"use client";

import { useGameStore } from "@/stores/game-store";
import { ThemeToggle } from "./theme-toggle";
import { ConnectionStatus } from "@/components/common/connection-status";
import { Copy, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function Header() {
  const roomId = useGameStore((s) => s.roomId);
  const playerName = useGameStore((s) => s.playerName);

  const copyRoomId = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      toast.success("房间号已复制！");
    }
  };

  return (
    <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="flex items-center justify-between h-12 px-4 max-w-screen-2xl mx-auto">
        {/* Left: Logo + Room */}
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold tracking-tight">
            <span className="text-red-600">曜</span>
            <span className="text-foreground">杂牌</span>
          </h1>
          {roomId && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded font-mono">
                {roomId}
              </span>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={copyRoomId} title="复制房间号">
                <Copy className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>

        {/* Right: Status + Name + Theme */}
        <div className="flex items-center gap-2">
          <ConnectionStatus />
          {playerName && (
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {playerName}
            </span>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
