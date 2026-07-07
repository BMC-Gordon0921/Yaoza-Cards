"use client";

import { useGameStore } from "@/stores/game-store";
import { CardComponent } from "@/components/cards/card-component";
import { getSpecialCardName, getSpecialCardDescription } from "@/lib/special-card-defs";
import { isSpecialCard } from "@/lib/card-utils";

export function LastPlayedArea() {
  const lastPlayed = useGameStore((s) => s.lastPlayed);
  const lastPlayerName = useGameStore((s) => s.lastPlayerName);

  if (!lastPlayed || lastPlayed.length === 0) {
    return (
      <div className="text-center text-muted-foreground/50 text-sm py-4">
        <div className="border-2 border-dashed border-muted-foreground/20 rounded-xl px-8 py-4">
          等待出牌...
        </div>
      </div>
    );
  }

  // Check if it's a special card
  const specialCard = lastPlayed.length === 1 && isSpecialCard(lastPlayed[0]) ? lastPlayed[0] : null;

  return (
    <div className="flex flex-col items-center gap-1">
      {lastPlayerName && (
        <span className="text-xs text-muted-foreground">{lastPlayerName} 打出</span>
      )}
      <div className="flex gap-1">
        {lastPlayed.map((card) => (
          <CardComponent key={card.instance_id} card={card} size="lg" />
        ))}
      </div>
      {specialCard && (
        <div className="text-center">
          <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
            {getSpecialCardName(specialCard.special_id ?? "")}
          </p>
          <p className="text-xs text-muted-foreground max-w-[200px]">
            {getSpecialCardDescription(specialCard.special_id ?? "")}
          </p>
        </div>
      )}
    </div>
  );
}
