"use client";

import { useGameStore } from "@/stores/game-store";
import { CardComponent } from "@/components/cards/card-component";
import { Badge } from "@/components/ui/badge";
import { Crown, WifiOff } from "lucide-react";

export function OtherPlayers() {
  const players = useGameStore((s) => s.players);
  const playerName = useGameStore((s) => s.playerName);
  const currentPlayerName = useGameStore((s) => s.currentPlayerName);

  // Filter out self (show only opponents)
  const opponents = players.filter((p) => p.name !== playerName);

  if (opponents.length === 0) return null;

  return (
    <div className="flex justify-center gap-2 md:gap-6 flex-wrap">
      {opponents.map((p) => {
        const isActive = p.name === currentPlayerName;

        return (
          <div
            key={p.name + p.seat}
            className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all ${
              isActive ? "bg-primary/10 ring-2 ring-primary/30" : ""
            }`}
          >
            {/* Player info */}
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-medium">
                {p.name}
              </span>
              {p.seat === 0 && <Crown className="h-3 w-3 text-yellow-500" />}
              {!p.is_online && <WifiOff className="h-3 w-3 text-red-500" />}
            </div>

            {/* Cards (face down) */}
            <CardComponent
              faceDown
              count={p.hand_count}
              size="sm"
            />

            {/* Status Badges */}
            <div className="flex gap-1 flex-wrap justify-center">
              {p.is_finished && (
                <Badge variant="success" className="text-[10px] px-1.5 py-0">完成</Badge>
              )}
              {p.seat === 0 && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">曜</Badge>
              )}
              {p.seat > 0 && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">虚</Badge>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
