"use client";

import { useState } from "react";
import { Dialog, DialogPopup, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useActionDialogStore } from "@/stores/action-dialog-store";
import { respondAction } from "@/lib/api";
import { SUIT_SYMBOLS } from "@/lib/constants";

const SUITS = ["黑桃", "红桃", "草花", "方片"];
const RANKS = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"];

export function WildcardAnyDialog() {
  const { isOpen, action, message, close } = useActionDialogStore();
  const [selectedSuit, setSelectedSuit] = useState<string | null>(null);
  const [selectedRank, setSelectedRank] = useState<string | null>(null);
  if (action !== "wildcard_any") return null;

  return (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>任意牌</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogContent className="gap-3">
          <div className="space-y-1">
            <p className="text-sm font-medium">选择花色</p>
            <div className="flex gap-2">
              {SUITS.map((s) => (
                <Button key={s} variant={selectedSuit === s ? "default" : "outline"} size="sm"
                  onClick={() => setSelectedSuit(s)}>
                  <span className={SUIT_SYMBOLS[s]?.color}>{SUIT_SYMBOLS[s]?.symbol}</span>
                  {s}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium">选择点数</p>
            <div className="flex gap-1 flex-wrap">
              {RANKS.map((r) => (
                <Button key={r} variant={selectedRank === r ? "default" : "outline"} size="sm"
                  className="w-10 h-9" onClick={() => setSelectedRank(r)}>
                  {r}
                </Button>
              ))}
            </div>
          </div>
        </DialogContent>
        <DialogFooter>
          <DialogClose>取消</DialogClose>
          <Button onClick={() => { if (selectedSuit && selectedRank) { respondAction("wildcard_any", { suit: selectedSuit, rank: selectedRank }); close(); } }} disabled={!selectedSuit || !selectedRank}>
            确认
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
