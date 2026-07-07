"use client";

import { useGameStore } from "@/stores/game-store";
import { PlayerList } from "./player-list";
import { RoomConfigDisplay } from "./room-config-display";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { startGame } from "@/lib/api";
import { Play, Copy, Users } from "lucide-react";
import { toast } from "sonner";

export function WaitingRoom() {
  const roomId = useGameStore((s) => s.roomId);
  const isHost = useGameStore((s) => s.isHost);
  const players = useGameStore((s) => s.players);
  const config = useGameStore((s) => s.config);
  const playerName = useGameStore((s) => s.playerName);

  const canStart = isHost && players.length >= 2;

  const copyRoomId = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      toast.success("房间号已复制！");
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">等待房间</CardTitle>
          <CardDescription>
            <button
              onClick={copyRoomId}
              className="inline-flex items-center gap-1 font-mono text-lg hover:underline cursor-pointer"
            >
              {roomId}
              <Copy className="h-4 w-4" />
            </button>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Players */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              玩家 ({players.length}/{config?.players_count ?? 4})
            </div>
            <PlayerList />
          </div>

          {/* Config */}
          {config && <RoomConfigDisplay config={config} />}

          {/* Start Button */}
          {isHost && (
            <Button
              className="w-full h-12 text-lg gap-2"
              disabled={!canStart}
              onClick={() => startGame()}
            >
              <Play className="h-5 w-5" />
              {canStart ? "开始游戏" : `等待玩家加入 (至少2人)`}
            </Button>
          )}

          {!isHost && (
            <p className="text-center text-muted-foreground text-sm">
              等待房主开始游戏...
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
