"use client";

import { useState } from "react";
import { Dialog, DialogPopup, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CardComponent } from "@/components/cards/card-component";
import { useActionDialogStore } from "@/stores/action-dialog-store";
import { useGameStore } from "@/stores/game-store";
import { respondAction } from "@/lib/api";

export function SwapStealDialog() {
  const { isOpen, action, message, targets, close } = useActionDialogStore();
  const hand = useGameStore((s) => s.hand);
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  if (action !== "swap_steal") return null;

  const handleConfirm = () => {
    if (selectedTarget && selectedCardId) {
      respondAction("swap_steal", {
        target: selectedTarget,
        give_card_instance_id: selectedCardId,
      });
      close();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>篡改牌</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogContent>
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium mb-1">选择目标玩家</p>
              <div className="flex gap-2 flex-wrap">
                {(targets ?? []).map((t) => (
                  <Button
                    key={t}
                    variant={selectedTarget === t ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedTarget(t)}
                  >
                    {t}
                  </Button>
                ))}
              </div>
            </div>
            {selectedTarget && (
              <div>
                <p className="text-sm font-medium mb-1">选择你要给对方的手牌</p>
                <div className="flex gap-1 flex-wrap">
                  {hand.map((card) => (
                    <CardComponent
                      key={card.instance_id}
                      card={card}
                      size="sm"
                      selected={selectedCardId === card.instance_id}
                      onClick={() => setSelectedCardId(card.instance_id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
        <DialogFooter>
          <DialogClose>取消</DialogClose>
          <Button onClick={handleConfirm} disabled={!selectedTarget || !selectedCardId}>确认</Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
