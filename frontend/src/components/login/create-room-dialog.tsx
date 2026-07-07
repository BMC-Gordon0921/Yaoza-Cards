"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogPopup, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { createRoom, listMods } from "@/lib/api";
import { DEFAULT_ROOM_CONFIG, MOD_DISPLAY_NAMES, MOD_DESCRIPTIONS } from "@/lib/constants";
import { useGameStore } from "@/stores/game-store";
import { ChevronDown, ChevronUp, Lock, Hash } from "lucide-react";

interface CreateRoomDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playerName: string;
  onRoomCreated: (roomId: string) => void;
}

export function CreateRoomDialog({ open, onOpenChange, playerName, onRoomCreated }: CreateRoomDialogProps) {
  const setRoomId = useGameStore((s) => s.setRoomId);
  const setIsHost = useGameStore((s) => s.setIsHost);
  const availableMods = useGameStore((s) => s.availableMods);

  const [config, setConfig] = useState({ ...DEFAULT_ROOM_CONFIG });
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [creating, setCreating] = useState(false);

  // Request mod list on mount
  useEffect(() => {
    if (open) {
      listMods();
    }
  }, [open]);

  // Listen for room_created
  useEffect(() => {
    if (!open) return;
    // The actual WebSocket handling is done in the room page;
    // for create_room, we'll poll for roomId change
    const check = setInterval(() => {
      const roomId = useGameStore.getState().roomId;
      if (roomId && creating) {
        clearInterval(check);
        setCreating(false);
        onRoomCreated(roomId);
      }
    }, 200);
    return () => clearInterval(check);
  }, [open, creating, onRoomCreated]);

  const handleCreate = () => {
    setCreating(true);
    setRoomId(null); // reset
    setIsHost(true);
    createRoom(playerName, {
      ...config,
      password: password || null,
      invite_code: inviteCode || null,
    } as Record<string, unknown> & import("@/types/game").RoomConfig);
  };

  const toggleMod = (modId: string) => {
    setConfig((prev) => ({
      ...prev,
      active_mods: prev.active_mods.includes(modId)
        ? prev.active_mods.filter((m) => m !== modId)
        : [...prev.active_mods, modId],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>创建房间</DialogTitle>
          <DialogDescription>配置游戏规则，邀请好友加入</DialogDescription>
        </DialogHeader>
        <ScrollArea maxHeight="60vh">
          <DialogContent className="gap-4">
            {/* Player Count */}
            <div className="space-y-2">
              <Label>玩家人数</Label>
              <div className="flex gap-2">
                {[2, 3, 4, 5, 6].map((n) => (
                  <Button
                    key={n}
                    variant={config.players_count === n ? "default" : "outline"}
                    size="sm"
                    onClick={() => setConfig((p) => ({ ...p, players_count: n }))}
                  >
                    {n}人
                  </Button>
                ))}
              </div>
            </div>

            {/* Deck Count */}
            <div className="space-y-2">
              <Label>牌副数</Label>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <Button
                    key={n}
                    variant={config.deck_count === n ? "default" : "outline"}
                    size="sm"
                    onClick={() => setConfig((p) => ({ ...p, deck_count: n }))}
                  >
                    {n}副
                  </Button>
                ))}
              </div>
            </div>

            {/* Hand Sizes */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="hand-size">[曜] 手牌数</Label>
                <Input
                  id="hand-size"
                  type="number"
                  min={4}
                  max={10}
                  value={config.hand_size}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, hand_size: parseInt(e.target.value) || 6 }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="virtual-hand">[虚] 手牌数</Label>
                <Input
                  id="virtual-hand"
                  type="number"
                  min={3}
                  max={10}
                  value={config.virtual_hand_size}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, virtual_hand_size: parseInt(e.target.value) || 5 }))
                  }
                />
              </div>
            </div>

            {/* Jokers */}
            <div className="flex items-center justify-between">
              <Label htmlFor="include-jokers">包含百搭牌 (大王/小王)</Label>
              <Switch
                id="include-jokers"
                checked={config.include_jokers}
                onCheckedChange={(v) => setConfig((p) => ({ ...p, include_jokers: !!v }))}
              />
            </div>

            {/* Active Mods */}
            {availableMods.length > 0 && (
              <div className="space-y-2">
                <Label>激活模组</Label>
                <div className="flex flex-wrap gap-2">
                  {availableMods.map((mod) => (
                    <Badge
                      key={mod.mod_id}
                      variant={config.active_mods.includes(mod.mod_id) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => toggleMod(mod.mod_id)}
                    >
                      {MOD_DISPLAY_NAMES[mod.mod_id] ?? mod.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Advanced Settings Toggle */}
            <Button
              variant="ghost"
              className="w-full justify-between text-sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              更多设置
              {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>

            {showAdvanced && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="special-count">特殊牌数量</Label>
                    <Input
                      id="special-count"
                      type="number"
                      min={0}
                      max={50}
                      value={config.special_card_count}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, special_card_count: parseInt(e.target.value) || 0 }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="skill-count">技能牌数量</Label>
                    <Input
                      id="skill-count"
                      type="number"
                      min={0}
                      max={50}
                      value={config.skill_card_count}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, skill_card_count: parseInt(e.target.value) || 0 }))
                      }
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="joker-count">每副百搭牌数</Label>
                  <Input
                    id="joker-count"
                    type="number"
                    min={0}
                    max={4}
                    value={config.joker_count}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, joker_count: parseInt(e.target.value) || 2 }))
                    }
                  />
                </div>
              </div>
            )}

            {/* Security Settings */}
            <Button
              variant="ghost"
              className="w-full justify-between text-sm"
              onClick={() => setShowSecurity(!showSecurity)}
            >
              <Lock className="h-4 w-4 mr-1" />
              安全设置 (可选)
              {showSecurity ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>

            {showSecurity && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="password">房间密码 (留空为公开房间)</Label>
                  <Input
                    id="password"
                    type="text"
                    placeholder="4-16位密码"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={4}
                    maxLength={16}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invite-code">
                    <Hash className="h-3 w-3 inline mr-1" />
                    自定义邀请码 (留空自动生成)
                  </Label>
                  <Input
                    id="invite-code"
                    type="text"
                    placeholder="4位字母或数字"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    maxLength={6}
                  />
                </div>
              </div>
            )}
          </DialogContent>
        </ScrollArea>
        <DialogFooter>
          <DialogClose>取消</DialogClose>
          <Button onClick={handleCreate} disabled={creating}>
            {creating ? "创建中..." : "创建房间"}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
