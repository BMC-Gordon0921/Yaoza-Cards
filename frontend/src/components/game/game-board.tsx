"use client";

import { useState, useMemo } from "react";
import { useGameStore } from "@/stores/game-store";
import { GameHeader } from "./game-header";
import { OtherPlayers } from "./other-players";
import { LastPlayedArea } from "./last-played-area";
import { MyHand } from "./my-hand";
import { ActionBar } from "./action-bar";
import { SpecialCardDialogRouter } from "@/components/dialogs/special-card-dialog";

export function GameBoard() {
  const [sortMode, setSortMode] = useState<"rank" | "suit">("rank");

  return (
    <div className="flex-1 flex flex-col h-full max-w-screen-2xl mx-auto w-full px-2 md:px-4">
      <GameHeader />

      <div className="flex-1 flex flex-col gap-2 md:gap-4 pb-2 min-h-0">
        {/* Other Players Area */}
        <div className="flex-shrink-0">
          <OtherPlayers />
        </div>

        {/* Last Played Area (center table) */}
        <div className="flex-1 flex items-center justify-center min-h-[80px]">
          <LastPlayedArea />
        </div>

        {/* My Hand (bottom) */}
        <div className="flex-shrink-0">
          <MyHand sortMode={sortMode} onSortModeChange={setSortMode} />
        </div>

        {/* Action Bar */}
        <div className="flex-shrink-0">
          <ActionBar />
        </div>
      </div>

      {/* Special Card Dialogs */}
      <SpecialCardDialogRouter />
    </div>
  );
}
