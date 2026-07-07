"use client";

import { useState } from "react";
import { Dialog, DialogPopup, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CardComponent } from "@/components/cards/card-component";
import { useActionDialogStore } from "@/stores/action-dialog-store";
import { respondAction } from "@/lib/api";

export function SelfDiscardDialog() {
  const { isOpen, action, message, hand, close } = useActionDialogStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  if (action !== "self_discard") return null;

  return (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>自爆卡车</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogContent>
          <div className="flex gap-1 flex-wrap justify-center">
            {(hand ?? []).map((card) => (
              <CardComponent key={card.instance_id} card={card} size="md"
                selected={selectedId === card.instance_id}
                onClick={() => setSelectedId(card.instance_id)}
              />
            ))}
          </div>
        </DialogContent>
        <DialogFooter>
          <DialogClose>取消</DialogClose>
          <Button onClick={() => { if (selectedId) { respondAction("self_discard", { card_instance_id: selectedId }); close(); } }} disabled={!selectedId}>
            确认弃牌
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
