"use client";

import { useGameStore } from "@/stores/game-store";
import { Badge } from "@/components/ui/badge";
import { Crown, Wifi, WifiOff, CheckCircle } from "lucide-react";

export function PlayerList() {
  const players = useGameStore((s) => s.players);
  const playerName = useGameStore((s) => s.playerName);

  if (players.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-4 text-sm">
        暂无玩家
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {players.map((p, i) => (
        <div
          key={p.name + i}
          className="flex items-center justify-between px-3 py-2 rounded-md bg-muted/50"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">
              {p.name}
              {p.name === playerName && (
                <span className="text-xs text-muted-foreground ml-1">(你)</span>
              )}
            </span>
            {p.seat === 0 && (
              <Badge variant="secondary" className="text-xs gap-1">
                <Crown className="h-3 w-3" />曜
              </Badge>
            )}
            {p.seat > 0 && (
              <Badge variant="outline" className="text-xs">
                虚
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {p.is_finished && (
              <Badge variant="success" className="text-xs gap-1">
                <CheckCircle className="h-3 w-3" /> 完成
              </Badge>
            )}
            {p.is_online ? (
              <Wifi className="h-3.5 w-3.5 text-green-500" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-red-500" />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
