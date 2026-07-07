"use client";

import { useGameStore } from "@/stores/game-store";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Trophy, Medal, Home } from "lucide-react";

export function GameOverOverlay() {
  const winner = useGameStore((s) => s.winner);
  const rankings = useGameStore((s) => s.rankings);
  const router = useRouter();

  const handleBackToHome = () => {
    useGameStore.getState().reset();
    router.push("/");
  };

  const medalColors = ["text-yellow-500", "text-gray-400", "text-amber-600"];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-in fade-in">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-2">
            <Trophy className="h-12 w-12 text-yellow-500" />
          </div>
          <CardTitle className="text-xl">游戏结束</CardTitle>
          <CardDescription>
            🏆 <span className="font-bold text-foreground">{winner}</span> 获胜！
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">最终排名</p>
            {(rankings ?? []).map((r, i) => (
              <div
                key={r.name}
                className="flex items-center justify-between px-3 py-2 rounded-md bg-muted/50"
              >
                <div className="flex items-center gap-2">
                  {i < 3 ? (
                    <Medal className={`h-4 w-4 ${medalColors[i] ?? "text-muted-foreground"}`} />
                  ) : (
                    <span className="text-xs text-muted-foreground w-4 text-center">{i + 1}</span>
                  )}
                  <span className="text-sm font-medium">{r.name}</span>
                </div>
                <span className="text-xs text-muted-foreground">剩 {r.hand_count} 张</span>
              </div>
            ))}
          </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full gap-2" onClick={handleBackToHome}>
            <Home className="h-4 w-4" />
            返回首页
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
