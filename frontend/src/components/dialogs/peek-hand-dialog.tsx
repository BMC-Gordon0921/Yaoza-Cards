"use client";

import { useState } from "react";
import { Dialog, DialogPopup, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useActionDialogStore } from "@/stores/action-dialog-store";
import { respondAction } from "@/lib/api";

export function PeekHandDialog() {
  const { isOpen, action, message, targets, close } = useActionDialogStore();
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  if (action !== "peek_hand") return null;

  return (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>查询牌</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogContent>
          <div className="space-y-2">
            <p className="text-sm font-medium">选择目标玩家</p>
            <div className="flex gap-2 flex-wrap">
              {(targets ?? []).map((t) => (
                <Button key={t} variant={selectedTarget === t ? "default" : "outline"} size="sm" onClick={() => setSelectedTarget(t)}>
                  {t}
                </Button>
              ))}
            </div>
          </div>
        </DialogContent>
        <DialogFooter>
          <DialogClose>取消</DialogClose>
          <Button onClick={() => { if (selectedTarget) { respondAction("peek_hand", { target: selectedTarget }); close(); } }} disabled={!selectedTarget}>
            确认
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
