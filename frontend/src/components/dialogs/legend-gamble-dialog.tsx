"use client";

import { Dialog, DialogPopup, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useActionDialogStore } from "@/stores/action-dialog-store";
import { respondAction } from "@/lib/api";
import { Trophy, Frown } from "lucide-react";

export function LegendGambleDialog() {
  const { isOpen, action, message, close } = useActionDialogStore();
  if (action !== "legend_gamble") return null;

  const handleChoice = (choice: string) => {
    respondAction("legend_gamble", { choice });
    close();
  };

  return (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>传奇</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogContent>
          <div className="flex gap-3 justify-center">
            <Button size="lg" className="h-16 w-32 text-lg gap-2" onClick={() => handleChoice("win")}>
              <Trophy className="h-5 w-5" />赢
            </Button>
            <Button size="lg" variant="outline" className="h-16 w-32 text-lg gap-2" onClick={() => handleChoice("lose")}>
              <Frown className="h-5 w-5" />输
            </Button>
          </div>
        </DialogContent>
        <DialogFooter>
          <DialogClose className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-muted">取消</DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
