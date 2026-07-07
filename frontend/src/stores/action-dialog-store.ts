// stores/action-dialog-store.ts — 特殊牌弹窗状态管理

import { create } from "zustand";
import type { Card } from "@/types/game";

export type ActionType =
  | "swap_steal"
  | "peek_hand"
  | "mass_discard_or_draw"
  | "self_discard"
  | "legend_gamble"
  | "wildcard_any"
  | "track_draw";

interface ActionDialogState {
  isOpen: boolean;
  action: ActionType | null;
  message: string;
  targets: string[] | null;
  choices: string[] | null;
  hand: Card[] | null;
  options: Card[] | null;

  open: (payload: {
    action: ActionType;
    message: string;
    targets?: string[];
    choices?: string[];
    hand?: Card[];
    options?: Card[];
  }) => void;
  close: () => void;
}

export const useActionDialogStore = create<ActionDialogState>((set) => ({
  isOpen: false,
  action: null,
  message: "",
  targets: null,
  choices: null,
  hand: null,
  options: null,

  open: (payload) =>
    set({
      isOpen: true,
      action: payload.action,
      message: payload.message,
      targets: payload.targets ?? null,
      choices: payload.choices ?? null,
      hand: payload.hand ?? null,
      options: payload.options ?? null,
    }),

  close: () =>
    set({
      isOpen: false,
      action: null,
      message: "",
      targets: null,
      choices: null,
      hand: null,
      options: null,
    }),
}));
