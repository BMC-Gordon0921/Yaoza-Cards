// types/game.ts — TypeScript interfaces matching backend schemas.py

export interface Card {
  suit: string;           // 黑桃|红桃|草花|方片|小王|大王|特殊牌
  rank: string;           // 3-2, S, B, ★
  special_id: string | null;
  instance_id: string;
}

export interface PlayerInfo {
  name: string;
  seat: number;
  is_online: boolean;
  is_finished: boolean;
  hand_count: number;
}

export interface Ranking {
  name: string;
  hand_count: number;
}

export interface RoomConfig {
  players_count: number;
  hand_size: number;
  virtual_hand_size: number;
  deck_count: number;
  include_jokers: boolean;
  joker_count: number;
  special_card_count: number;
  skill_card_count: number;
  active_mods: string[];
  mods_config: Record<string, unknown>;
  password?: string | null;
  invite_code?: string | null;
}

export interface ModInfo {
  mod_id: string;
  name: string;
  version: string;
  description: string;
}

export interface SpecialCardDef {
  card_id: string;
  name: string;
  description: string;
  effect_type: string;
  pressure: boolean;
  is_basic: boolean;
  counters: string[];
}
