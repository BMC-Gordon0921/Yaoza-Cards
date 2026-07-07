"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogPopup, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { joinRoom, checkRoom } from "@/lib/api";
import { useGameStore } from "@/stores/game-store";
import { toast } from "sonner";

interface JoinRoomDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playerName: string;
  onRoomJoined: (roomId: string) => void;
}

export function JoinRoomDialog({ open, onOpenChange, playerName, onRoomJoined }: JoinRoomDialogProps) {
  const setRoomId = useGameStore((s) => s.setRoomId);
  const [roomIdInput, setRoomIdInput] = useState("");
  const [password, setPassword] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);
  const [joining, setJoining] = useState(false);

  // Check room when ID changes
  useEffect(() => {
    if (roomIdInput.length >= 4) {
      checkRoom(roomIdInput.toUpperCase());
    }
  }, [roomIdInput]);

  // Poll for room join result
  useEffect(() => {
    if (!open) return;
    const check = setInterval(() => {
      const roomId = useGameStore.getState().roomId;
      const playerId = useGameStore.getState().playerId;
      if (roomId && playerId && joining) {
        clearInterval(check);
        setJoining(false);
        onRoomJoined(roomId);
      }
    }, 200);
    return () => clearInterval(check);
  }, [open, joining, onRoomJoined]);

  // Listen for room_info (needs_password)
  useEffect(() => {
    // Handled by WebSocket message handler in room page
  }, []);

  const handleJoin = () => {
    if (roomIdInput.trim().length < 4) {
      toast.error("请输入有效的房间号");
      return;
    }
    setJoining(true);
    setRoomId(null);
    joinRoom(roomIdInput.trim().toUpperCase(), playerName, password || undefined);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>加入房间</DialogTitle>
          <DialogDescription>输入房间号加入已有房间</DialogDescription>
        </DialogHeader>
        <DialogContent className="gap-4">
          <div className="space-y-2">
            <Label htmlFor="room-id">房间号</Label>
            <Input
              id="room-id"
              placeholder="输入 6 位房间号"
              value={roomIdInput}
              onChange={(e) => setRoomIdInput(e.target.value.toUpperCase())}
              maxLength={6}
              className="font-mono text-lg tracking-widest text-center"
              autoFocus
            />
          </div>
          {needsPassword && (
            <div className="space-y-2">
              <Label htmlFor="join-password">房间密码</Label>
              <Input
                id="join-password"
                type="password"
                placeholder="输入房间密码"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}
        </DialogContent>
        <DialogFooter>
          <DialogClose>取消</DialogClose>
          <Button onClick={handleJoin} disabled={joining || roomIdInput.trim().length < 4}>
            {joining ? "加入中..." : "加入房间"}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
