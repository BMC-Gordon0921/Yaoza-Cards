"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface NameInputProps {
  onNameSet: (name: string) => void;
}

export function NameInput({ onNameSet }: NameInputProps) {
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length >= 1) {
      onNameSet(trimmed);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="player-name">角色名</Label>
        <Input
          id="player-name"
          placeholder="输入你的角色名 (1-16字)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={16}
          autoFocus
        />
      </div>
      <Button type="submit" className="w-full" disabled={name.trim().length < 1}>
        确认
      </Button>
    </form>
  );
}
