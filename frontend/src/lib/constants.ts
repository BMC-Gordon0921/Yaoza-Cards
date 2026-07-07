// lib/constants.ts — 卡牌相关的常量、中文标签、映射表

// 花色 → 符号 & 颜色
export const SUIT_SYMBOLS: Record<string, { symbol: string; color: string }> = {
  黑桃: { symbol: "♠", color: "text-gray-900 dark:text-gray-200" },
  红桃: { symbol: "♥", color: "text-red-600" },
  草花: { symbol: "♣", color: "text-gray-900 dark:text-gray-200" },
  方片: { symbol: "♦", color: "text-red-600" },
  小王: { symbol: "🃏", color: "text-red-600" },
  大王: { symbol: "🃏", color: "text-red-600" },
  特殊牌: { symbol: "★", color: "text-blue-600" },
};

// 点数排序映射 (匹配后端 RANK_ORDER: 3=0, ..., 2=12, S=13, B=14)
export const RANK_ORDER: Record<string, number> = {
  "3": 0, "4": 1, "5": 2, "6": 3, "7": 4, "8": 5,
  "9": 6, "10": 7, "J": 8, "Q": 9, "K": 10, "A": 11, "2": 12,
  "S": 13, "B": 14, "★": -1,
};

// 显示用的点数标签
export const RANK_DISPLAY: Record<string, string> = {
  "3": "3", "4": "4", "5": "5", "6": "6", "7": "7",
  "8": "8", "9": "9", "10": "10", "J": "J", "Q": "Q",
  "K": "K", "A": "A", "2": "2",
  "S": "小王", "B": "大王", "★": "★",
};

// 花色显示标签
export const SUIT_DISPLAY: Record<string, string> = {
  黑桃: "♠", 红桃: "♥", 草花: "♣", 方片: "♦",
  小王: "小", 大王: "大", 特殊牌: "特",
};

// 游戏错误码
export const ERROR_MESSAGES: Record<number, string> = {
  101: "还没轮到你",
  102: "手牌中没有这张牌",
  103: "出牌不符合规则",
  200: "无法加入房间",
  201: "密码错误",
  400: "消息格式错误",
  404: "未知操作",
};

// 默认房间配置
export const DEFAULT_ROOM_CONFIG = {
  players_count: 4,
  hand_size: 6,
  virtual_hand_size: 5,
  deck_count: 1,
  include_jokers: true,
  joker_count: 2,
  special_card_count: 0,
  skill_card_count: 0,
  active_mods: ["basic_specials"] as string[],
  mods_config: {},
  password: null,
  invite_code: null,
};

// 可用模组列表 (默认只有 basic_specials)
export const DEFAULT_MODS = ["basic_specials"];

// 模组显示名称
export const MOD_DISPLAY_NAMES: Record<string, string> = {
  basic_specials: "基础特殊牌",
};

// 模组描述
export const MOD_DESCRIPTIONS: Record<string, string> = {
  basic_specials: "包含 12 张基础特殊牌 (A1-A12): 乾坤大挪移、追踪牌、武器牌、篡改牌 等",
};
