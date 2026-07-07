"use client";

import { useMemo } from "react";
import { useGameStore } from "@/stores/game-store";
import { CardComponent } from "@/components/cards/card-component";
import { CardSorter } from "@/components/cards/card-sorter";
import { sortHand, sortHandBySuit } from "@/lib/card-utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface MyHandProps {
  sortMode: "rank" | "suit";
  onSortModeChange: (mode: "rank" | "suit") => void;
}

export function MyHand({ sortMode, onSortModeChange }: MyHandProps) {
  const hand = useGameStore((s) => s.hand);
  const selectedCardIds = useGameStore((s) => s.selectedCardIds);
  const toggleCardSelection = useGameStore((s) => s.toggleCardSelection);
  const currentPlayerName = useGameStore((s) => s.currentPlayerName);
  const playerName = useGameStore((s) => s.playerName);
  const gameOver = useGameStore((s) => s.gameOver);

  const isMyTurn = currentPlayerName === playerName && !gameOver;

  const sortedHand = useMemo(() => {
    if (sortMode === "suit") return sortHandBySuit(hand);
    return sortHand(hand);
  }, [hand, sortMode]);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs text-muted-foreground">
          手牌 ({hand.length})
        </span>
        <CardSorter sortMode={sortMode} onSortModeChange={onSortModeChange} />
      </div>

      <ScrollArea maxHeight="200px">
        <div className="flex gap-1 md:gap-1.5 pb-1 px-1 justify-center flex-wrap">
          {sortedHand.length === 0 ? (
            <div className="text-sm text-muted-foreground/50 py-4">手牌为空</div>
          ) : (
            sortedHand.map((card) => (
              <CardComponent
                key={card.instance_id}
                card={card}
                size="md"
                selected={selectedCardIds.has(card.instance_id)}
                disabled={!isMyTurn}
                onClick={() => {
                  if (isMyTurn) toggleCardSelection(card.instance_id);
                }}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
