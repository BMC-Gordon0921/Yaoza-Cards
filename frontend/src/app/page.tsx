"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { NameInput } from "@/components/login/name-input";
import { CreateRoomDialog } from "@/components/login/create-room-dialog";
import { JoinRoomDialog } from "@/components/login/join-room-dialog";
import { useGameStore } from "@/stores/game-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Swords, Users } from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const playerName = useGameStore((s) => s.playerName);
  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  const handleRoomCreated = (roomId: string) => {
    setShowCreate(false);
    router.push(`/room/${roomId}`);
  };

  const handleRoomJoined = (roomId: string) => {
    setShowJoin(false);
    router.push(`/room/${roomId}`);
  };

  if (!playerName) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">
              <span className="text-red-600">曜</span>杂牌
            </CardTitle>
            <CardDescription>输入你的角色名开始游戏</CardDescription>
          </CardHeader>
          <CardContent>
            <NameInput onNameSet={(name) => setPlayerName(name)} />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            <span className="text-red-600">曜</span>杂牌
          </CardTitle>
          <CardDescription>欢迎，{playerName}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button className="w-full h-12 text-lg gap-2" onClick={() => setShowCreate(true)}>
            <Swords className="h-5 w-5" />
            创建房间
          </Button>
          <Separator />
          <Button variant="outline" className="w-full h-12 text-lg gap-2" onClick={() => setShowJoin(true)}>
            <Users className="h-5 w-5" />
            加入房间
          </Button>
        </CardContent>
      </Card>

      <CreateRoomDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        playerName={playerName}
        onRoomCreated={handleRoomCreated}
      />
      <JoinRoomDialog
        open={showJoin}
        onOpenChange={setShowJoin}
        playerName={playerName}
        onRoomJoined={handleRoomJoined}
      />
    </div>
  );
}
