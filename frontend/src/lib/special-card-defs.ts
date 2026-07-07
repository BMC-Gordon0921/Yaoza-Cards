// lib/special-card-defs.ts — 特殊牌客户端定义 (镜像后端 basic_specials.py)

import type { SpecialCardDef } from "@/types/game";

export const SPECIAL_CARD_DEFS: Record<string, SpecialCardDef> = {
  A1: {
    card_id: "A1",
    name: "乾坤大挪移",
    description: "将所有玩家的手牌顺时针交换",
    effect_type: "rotate_clockwise",
    pressure: false,
    is_basic: true,
    counters: ["A2"],
  },
  A2: {
    card_id: "A2",
    name: "挪移大乾坤",
    description: "将所有玩家的手牌逆时针交换",
    effect_type: "rotate_counterclockwise",
    pressure: false,
    is_basic: true,
    counters: ["A1"],
  },
  A3: {
    card_id: "A3",
    name: "追踪牌",
    description: "从牌堆顶部摸3张牌，选择1张加入手牌，其余放回牌堆底部",
    effect_type: "track_draw",
    pressure: false,
    is_basic: true,
    counters: [],
  },
  A4: {
    card_id: "A4",
    name: "武器牌",
    description: "视为超级炸弹，可以压制任何非炸弹牌型和普通炸弹",
    effect_type: "weapon_bomb",
    pressure: true,
    is_basic: true,
    counters: [],
  },
  A5: {
    card_id: "A5",
    name: "篡改牌",
    description: "从目标玩家手牌中随机抽取1张，再从自己手牌中选择1张给对方",
    effect_type: "swap_steal",
    pressure: false,
    is_basic: true,
    counters: [],
  },
  A6: {
    card_id: "A6",
    name: "查询牌",
    description: "随机查看目标玩家的3张手牌",
    effect_type: "peek_hand",
    pressure: false,
    is_basic: true,
    counters: [],
  },
  A7: {
    card_id: "A7",
    name: "时间管理大师",
    description: "从弃牌堆中随机抽取2张牌加入手牌",
    effect_type: "recycle_discard",
    pressure: false,
    is_basic: true,
    counters: [],
  },
  A8: {
    card_id: "A8",
    name: "能量守恒定律",
    description: "选择：所有玩家各弃1张牌，或所有玩家各抽1张牌",
    effect_type: "mass_discard_or_draw",
    pressure: false,
    is_basic: true,
    counters: [],
  },
  A9: {
    card_id: "A9",
    name: "自爆卡车",
    description: "选择自己手牌中的1张牌丢弃",
    effect_type: "self_discard",
    pressure: false,
    is_basic: true,
    counters: [],
  },
  A10: {
    card_id: "A10",
    name: "传奇",
    description: "猜测自己本局会赢还是会输，猜对则下局额外获得一张百搭牌",
    effect_type: "legend_gamble",
    pressure: false,
    is_basic: true,
    counters: [],
  },
  A11: {
    card_id: "A11",
    name: "任意牌",
    description: "可以视为任意一张非特殊牌的普通牌",
    effect_type: "wildcard_any",
    pressure: false,
    is_basic: true,
    counters: [],
  },
  A12: {
    card_id: "A12",
    name: "清扫者",
    description: "揭示牌堆顶部非特殊牌，所有玩家必须弃掉手中所有相同点数的牌",
    effect_type: "sweeper",
    pressure: false,
    is_basic: true,
    counters: [],
  },
};

/** 获取特殊牌名称 */
export function getSpecialCardName(cardId: string): string {
  return SPECIAL_CARD_DEFS[cardId]?.name ?? `未知特殊牌(${cardId})`;
}

/** 获取特殊牌描述 */
export function getSpecialCardDescription(cardId: string): string {
  return SPECIAL_CARD_DEFS[cardId]?.description ?? "";
}
