"use client";

import { useGameStore } from "@/stores/game-store";
import { Badge } from "@/components/ui/badge";
import { Swords, Package } from "lucide-react";

export function GameHeader() {
  const deckCount = useGameStore((s) => s.deckCount);
  const currentPlayerName = useGameStore((s) => s.currentPlayerName);
  const playerName = useGameStore((s) => s.playerName);

  const isMyTurn = currentPlayerName === playerName;

  return (
    <div className="flex items-center justify-between py-2 flex-shrink-0">
      {/* Deck Count */}
      <div className="flex items-center gap-2 text-sm">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted">
          <Package className="h-4 w-4 text-muted-foreground" />
          <span className="font-mono font-bold">{deckCount}</span>
          <span className="text-muted-foreground text-xs">张</span>
        </div>
      </div>

      {/* Turn Indicator */}
      <div className="flex items-center gap-2">
        {isMyTurn ? (
          <Badge variant="default" className="text-sm px-4 py-1 gap-1.5 animate-pulse">
            <Swords className="h-4 w-4" />
            你的回合
          </Badge>
        ) : (
          <Badge variant="outline" className="text-sm px-4 py-1">
            轮到: {currentPlayerName ?? "—"}
          </Badge>
        )}
      </div>
    </div>
  );
}
