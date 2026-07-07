// types/websocket.ts — WebSocket message type definitions

import type { Card, PlayerInfo, Ranking, ModInfo } from "./game";

// ========== Client → Server Messages ==========

export interface ClientMessage {
  action: string;
  data?: Record<string, unknown>;
}

export interface CreateRoomData {
  player_name: string;
  config?: Record<string, unknown>;
}

export interface JoinRoomData {
  room_id: string;
  player_name: string;
  password?: string;
}

export interface PlayCardsData {
  cards: Card[];
}

export interface RespondActionData {
  action_type: string;
  response: Record<string, unknown>;
}

// ========== Server → Client Messages ==========

export interface ServerMessage {
  type: string;
  payload?: Record<string, unknown>;
}

export interface RoomCreatedPayload {
  room_id: string;
}

export interface JoinedPayload {
  player_id: string;
  seat: number;
}

export interface PlayerJoinedPayload {
  player_name: string;
  seat: number;
  players: PlayerInfo[];
}

export interface PlayerOfflinePayload {
  player_name: string;
}

export interface GameStartedPayload {
  hand: Card[];
  current_player: string;
  deck_count: number;
}

export interface YourTurnPayload {
  last_played: Card[] | null;
  hand: Card[];
  deck_count: number;
}

export interface PlayResultPayload {
  player: string;
  cards: Card[];
  next_player: string | null;
}

export interface PassDrawPayload {
  player: string;
  drawn_card: Card | null;
  next_player: string | null;
}

export interface PassNoDrawPayload {
  player: string;
}

export interface GameOverPayload {
  winner: string;
  rankings: Ranking[];
}

export interface ErrorPayload {
  code: number;
  message: string;
}

export interface ModListPayload {
  mods: ModInfo[];
}

export interface SpecialPlayedPayload {
  player: string;
  card: Card;
  card_name: string;
  effect: string;
  description: string;
}

export interface ActionRequiredPayload {
  action: string;
  message: string;
  targets?: string[];
  choices?: string[];
  hand?: Card[];
}

export interface SpecialResultPayload {
  effect: string;
  cards?: Card[];
  revealed?: Card;
  total_discarded?: number;
}

export interface TrackDrawResultPayload {
  drawn: Card[];
  chosen: Card;
}

export interface GameStatePayload {
  hand: Card[];
  last_played: Card[] | null;
  current_player: string | null;
  deck_count: number;
  players: PlayerInfo[];
}

export interface RoomInfoPayload {
  exists: boolean;
  needs_password: boolean;
}
