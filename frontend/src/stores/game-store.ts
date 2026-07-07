// stores/game-store.ts — 主游戏状态管理

import { create } from "zustand";
import type { Card, PlayerInfo, Ranking, RoomConfig } from "@/types/game";

interface GameState {
  // === 玩家身份 ===
  playerId: string | null;
  playerName: string;
  seat: number;

  // === 房间 ===
  roomId: string | null;
  isHost: boolean;
  config: RoomConfig | null;
  players: PlayerInfo[];

  // === 连线 ===
  connectionStatus: "disconnected" | "connecting" | "connected";

  // === 游戏 ===
  gameStarted: boolean;
  gameOver: boolean;
  hand: Card[];
  lastPlayed: Card[] | null;
  lastPlayerName: string | null;
  currentPlayerName: string | null;
  deckCount: number;
  winner: string | null;
  rankings: Ranking[];

  // === 选牌 ===
  selectedCardIds: Set<string>;

  // === 模组 ===
  availableMods: Array<{ mod_id: string; name: string; version: string; description: string }>;

  // === Actions ===
  setPlayerId: (id: string) => void;
  setPlayerName: (name: string) => void;
  setRoomId: (id: string | null) => void;
  setIsHost: (v: boolean) => void;
  setConfig: (config: RoomConfig) => void;
  setPlayers: (players: PlayerInfo[]) => void;
  setHand: (cards: Card[]) => void;
  removeCardsFromHand: (instanceIds: string[]) => void;
  addCardToHand: (card: Card) => void;
  setLastPlayed: (cards: Card[] | null) => void;
  setLastPlayerName: (name: string | null) => void;
  setCurrentPlayer: (name: string | null) => void;
  setDeckCount: (n: number) => void;
  setGameStarted: (v: boolean) => void;
  setGameOver: (winner: string, rankings: Ranking[]) => void;
  setConnectionStatus: (s: "disconnected" | "connecting" | "connected") => void;
  setSeat: (n: number) => void;
  setAvailableMods: (mods: Array<{ mod_id: string; name: string; version: string; description: string }>) => void;

  // 选牌
  toggleCardSelection: (instanceId: string) => void;
  clearSelection: () => void;
  setSelection: (ids: string[]) => void;

  // 重置
  reset: () => void;
}

const initialState = {
  playerId: null,
  playerName: "",
  seat: -1,
  roomId: null,
  isHost: false,
  config: null,
  players: [],
  connectionStatus: "disconnected" as const,
  gameStarted: false,
  gameOver: false,
  hand: [],
  lastPlayed: null,
  lastPlayerName: null,
  currentPlayerName: null,
  deckCount: 0,
  winner: null,
  rankings: [],
  selectedCardIds: new Set<string>(),
  availableMods: [],
};

export const useGameStore = create<GameState>((set) => ({
  ...initialState,

  setPlayerId: (id) => set({ playerId: id }),
  setPlayerName: (name) => set({ playerName: name }),
  setRoomId: (id) => set({ roomId: id }),
  setIsHost: (v) => set({ isHost: v }),
  setConfig: (config) => set({ config }),
  setPlayers: (players) => set({ players }),
  setHand: (cards) => set({ hand: cards }),
  removeCardsFromHand: (instanceIds) =>
    set((state) => ({
      hand: state.hand.filter((c) => !instanceIds.includes(c.instance_id)),
    })),
  addCardToHand: (card) =>
    set((state) => ({
      hand: [...state.hand, card],
    })),
  setLastPlayed: (cards) => set({ lastPlayed: cards }),
  setLastPlayerName: (name) => set({ lastPlayerName: name }),
  setCurrentPlayer: (name) => set({ currentPlayerName: name }),
  setDeckCount: (n) => set({ deckCount: n }),
  setGameStarted: (v) => set({ gameStarted: v }),
  setGameOver: (winner, rankings) => set({ gameOver: true, winner, rankings }),
  setConnectionStatus: (s) => set({ connectionStatus: s }),
  setSeat: (n) => set({ seat: n }),
  setAvailableMods: (mods) => set({ availableMods: mods }),

  toggleCardSelection: (instanceId) =>
    set((state) => {
      const next = new Set(state.selectedCardIds);
      if (next.has(instanceId)) {
        next.delete(instanceId);
      } else {
        next.add(instanceId);
      }
      return { selectedCardIds: next };
    }),
  clearSelection: () => set({ selectedCardIds: new Set<string>() }),
  setSelection: (ids) => set({ selectedCardIds: new Set(ids) }),

  reset: () => set({ ...initialState, selectedCardIds: new Set<string>() }),
}));
