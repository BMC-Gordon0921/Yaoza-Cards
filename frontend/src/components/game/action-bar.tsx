"use client";

import { useGameStore } from "@/stores/game-store";
import { Button } from "@/components/ui/button";
import { playCards, passTurn } from "@/lib/api";
import { Swords, Hand } from "lucide-react";
import { toast } from "sonner";

export function ActionBar() {
  const selectedCardIds = useGameStore((s) => s.selectedCardIds);
  const hand = useGameStore((s) => s.hand);
  const clearSelection = useGameStore((s) => s.clearSelection);
  const currentPlayerName = useGameStore((s) => s.currentPlayerName);
  const playerName = useGameStore((s) => s.playerName);
  const gameOver = useGameStore((s) => s.gameOver);

  const isMyTurn = currentPlayerName === playerName && !gameOver;
  const selectedCount = selectedCardIds.size;

  const handlePlay = () => {
    if (selectedCount === 0) {
      toast.warning("请先选择要出的牌");
      return;
    }
    const selectedCards = hand.filter((c) => selectedCardIds.has(c.instance_id));
    playCards(selectedCards);
    // Don't clear selection immediately - server will confirm via message
  };

  const handlePass = () => {
    passTurn();
    clearSelection();
  };

  return (
    <div className="flex items-center justify-center gap-3 py-2">
      {/* Play Button */}
      <Button
        className="h-10 px-6 gap-2 text-base"
        disabled={!isMyTurn || selectedCount === 0}
        onClick={handlePlay}
      >
        <Swords className="h-4 w-4" />
        出牌
        {selectedCount > 0 && (
          <span className="ml-1 text-sm opacity-80">({selectedCount}张)</span>
        )}
      </Button>

      {/* Pass Button */}
      <Button
        variant="outline"
        className="h-10 px-6 gap-2 text-base"
        disabled={!isMyTurn}
        onClick={handlePass}
      >
        <Hand className="h-4 w-4" />
        过
      </Button>
    </div>
  );
}
