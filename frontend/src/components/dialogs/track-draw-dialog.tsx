"use client";

import { useState } from "react";
import { Dialog, DialogPopup, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CardComponent } from "@/components/cards/card-component";
import { useActionDialogStore } from "@/stores/action-dialog-store";
import { respondAction } from "@/lib/api";

export function TrackDrawDialog() {
  const { isOpen, action, message, options, close } = useActionDialogStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  if (action !== "track_draw") return null;

  return (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>追踪牌</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogContent>
          <div className="flex gap-3 justify-center">
            {(options ?? []).map((card) => (
              <CardComponent
                key={card.instance_id}
                card={card}
                size="lg"
                selected={selectedId === card.instance_id}
                onClick={() => setSelectedId(card.instance_id)}
              />
            ))}
          </div>
        </DialogContent>
        <DialogFooter>
          <DialogClose>取消</DialogClose>
          <Button onClick={() => { if (selectedId) { respondAction("track_draw", { chosen_instance_id: selectedId }); close(); } }} disabled={!selectedId}>
            选择此牌
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
