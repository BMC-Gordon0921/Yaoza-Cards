"use client";

import { Dialog, DialogPopup, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useActionDialogStore } from "@/stores/action-dialog-store";
import { respondAction } from "@/lib/api";

export function MassDiscardDialog() {
  const { isOpen, action, message, choices, close } = useActionDialogStore();
  if (action !== "mass_discard_or_draw") return null;

  const handleChoice = (choice: string) => {
    respondAction("mass_discard_or_draw", { choice });
    close();
  };

  return (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>能量守恒定律</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogContent>
          <div className="flex gap-3 justify-center">
            {(choices ?? ["discard", "draw"]).map((c) => (
              <Button key={c} size="lg" className="h-16 w-32 text-lg" onClick={() => handleChoice(c)}>
                {c === "discard" ? "全体弃一张" : c === "draw" ? "全体抽一张" : c}
              </Button>
            ))}
          </div>
        </DialogContent>
        <DialogFooter>
          <DialogClose>取消</DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
