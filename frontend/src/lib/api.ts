// lib/api.ts — WebSocket 发送辅助函数

import type { Card } from "@/types/game";
import type { RoomConfig } from "@/types/game";

/** 全局 WebSocket 发送函数引用 */
let _sendFn: ((action: string, data?: Record<string, unknown>) => void) | null = null;

export function setSendFn(fn: (action: string, data?: Record<string, unknown>) => void) {
  _sendFn = fn;
}

export function clearSendFn() {
  _sendFn = null;
}

function send(action: string, data?: Record<string, unknown>) {
  if (!_sendFn) {
    console.warn("WebSocket not connected, cannot send:", action);
    return;
  }
  _sendFn(action, data);
}

// ========== 客户端 Action 封装 ==========

export function createRoom(playerName: string, config: Partial<RoomConfig>) {
  send("create_room", { player_name: playerName, config });
}

export function joinRoom(roomId: string, playerName: string, password?: string) {
  send("join_room", { room_id: roomId, player_name: playerName, password });
}

export function startGame() {
  send("start_game");
}

export function playCards(cards: Card[]) {
  send("play_cards", { cards });
}

export function passTurn() {
  send("pass");
}

export function listMods() {
  send("list_mods");
}

export function ping() {
  send("ping");
}

export function respondAction(actionType: string, response: Record<string, unknown>) {
  send("respond_action", { action_type: actionType, response });
}

export function checkRoom(roomId: string) {
  send("check_room", { room_id: roomId });
}
