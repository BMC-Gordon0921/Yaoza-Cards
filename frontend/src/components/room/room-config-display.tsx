"use client";

import type { RoomConfig } from "@/types/game";
import { MOD_DISPLAY_NAMES } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface RoomConfigDisplayProps {
  config: RoomConfig;
}

export function RoomConfigDisplay({ config }: RoomConfigDisplayProps) {
  return (
    <div className="space-y-2 text-sm">
      <Separator />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
        <span>{config.players_count}人局</span>
        <span>{config.deck_count}副牌</span>
        <span>曜{config.hand_size}张 / 虚{config.virtual_hand_size}张</span>
        <span>{config.include_jokers ? "含百搭牌" : "无百搭牌"}</span>
        {config.special_card_count > 0 && <span>特殊牌×{config.special_card_count}</span>}
      </div>
      {config.password && (
        <div className="text-muted-foreground">
          🔒 密码保护
        </div>
      )}
      {config.active_mods.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {config.active_mods.map((m) => (
            <Badge key={m} variant="secondary" className="text-xs">
              {MOD_DISPLAY_NAMES[m] ?? m}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
