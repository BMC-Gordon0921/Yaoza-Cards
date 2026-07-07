// lib/card-utils.ts — 卡牌比较、排序、格式化工具函数

import type { Card } from "@/types/game";
import { RANK_ORDER } from "./constants";

/** 判断是否为百搭牌 */
export function isJoker(card: Card): boolean {
  return card.suit === "小王" || card.suit === "大王";
}

/** 判断是否为特殊牌 */
export function isSpecialCard(card: Card): boolean {
  return card.special_id !== null && card.special_id !== undefined;
}

/** 判断是否为标准普通牌 */
export function isStandardCard(card: Card): boolean {
  return !isJoker(card) && !isSpecialCard(card);
}

/** 获取卡牌的排序权重 (用于手牌排序) */
export function getCardSortOrder(card: Card): number {
  if (isSpecialCard(card)) return 1000; // 特殊牌排最后
  if (isJoker(card)) {
    return card.suit === "小王" ? 998 : 999; // 百搭牌排倒数第二/第一
  }
  // 先按点数，再按花色
  const rankOrder = RANK_ORDER[card.rank] ?? -1;
  const suitOrder = ["黑桃", "红桃", "草花", "方片"].indexOf(card.suit);
  return rankOrder * 4 + suitOrder;
}

/** 排序手牌 */
export function sortHand(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => getCardSortOrder(a) - getCardSortOrder(b));
}

/** 按花色分组排序 */
export function sortHandBySuit(cards: Card[]): Card[] {
  const suitOrder = ["黑桃", "红桃", "草花", "方片", "小王", "大王", "特殊牌"];
  return [...cards].sort((a, b) => {
    const si = suitOrder.indexOf(a.suit);
    const sj = suitOrder.indexOf(b.suit);
    if (si !== sj) return si - sj;
    return (RANK_ORDER[a.rank] ?? -1) - (RANK_ORDER[b.rank] ?? -1);
  });
}

/** 获取卡牌的简短显示文本 */
export function getCardDisplay(card: Card): string {
  if (isSpecialCard(card)) {
    return card.special_id ?? "??";
  }
  if (isJoker(card)) {
    return card.suit === "小王" ? "小" : "大";
  }
  return `${card.rank}`;
}

/** 获取卡牌花色的表情符号 */
export function getSuitEmoji(card: Card): string {
  const map: Record<string, string> = {
    黑桃: "♠", 红桃: "♥", 草花: "♣", 方片: "♦",
    小王: "🃏", 大王: "🃏", 特殊牌: "★",
  };
  return map[card.suit] ?? "?";
}
