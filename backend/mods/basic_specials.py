# mods/basic_specials.py
"""基础特殊牌模组 — 12 张蓝色基础特殊牌 (A1-A12)。

所有基础特殊牌均为通体蓝色，在游戏开始时混入牌堆。
- 非压制型: 可在任意出牌时机打出，触发效果后轮到下家
- 压制型 (A4 武器牌): 必须用于压制上一手牌，视为超级炸弹
"""

from typing import List
from mods.base import GameMod
from schemas import Card, Suit, Rank


def _make_special(card_id: str) -> Card:
    """创建一张特殊牌。"""
    return Card(suit=Suit.special, rank=Rank.special, special_id=card_id)


# ── 12 张基础特殊牌定义 ─────────────────────────────────────

SPECIAL_CARD_DEFS: dict[str, dict] = {
    "A1": {
        "card_id": "A1",
        "name": "乾坤大挪移",
        "description": "将所有玩家的手牌顺时针交换",
        "effect_type": "rotate_clockwise",
        "pressure": False,
        "is_basic": True,
        "counters": ["A2"],
    },
    "A2": {
        "card_id": "A2",
        "name": "挪移大乾坤",
        "description": "将所有玩家的手牌逆时针交换",
        "effect_type": "rotate_counterclockwise",
        "pressure": False,
        "is_basic": True,
        "counters": ["A1"],
    },
    "A3": {
        "card_id": "A3",
        "name": "追踪牌",
        "description": "从牌库顶摸三张牌，选择一张置入手牌，剩余放牌库底部",
        "effect_type": "track_draw",
        "pressure": False,
        "is_basic": True,
    },
    "A4": {
        "card_id": "A4",
        "name": "武器牌",
        "description": "打出视为一个炸弹，优先级高于普通炸弹",
        "effect_type": "weapon_bomb",
        "pressure": True,
        "is_basic": True,
        "bomb_level": 99,  # 超级炸弹，高于普通炸弹
    },
    "A5": {
        "card_id": "A5",
        "name": "篡改牌",
        "description": "选择一名玩家，从其手牌中抽取一张，再从你的手牌中选择一张置入对方手牌",
        "effect_type": "swap_steal",
        "pressure": False,
        "is_basic": True,
    },
    "A6": {
        "card_id": "A6",
        "name": "查询牌",
        "description": "选择一名玩家，随机查询对方的三张手牌",
        "effect_type": "peek_hand",
        "pressure": False,
        "is_basic": True,
    },
    "A7": {
        "card_id": "A7",
        "name": "时间管理大师",
        "description": "从废牌区中随机抽取两张牌",
        "effect_type": "recycle_discard",
        "pressure": False,
        "is_basic": True,
    },
    "A8": {
        "card_id": "A8",
        "name": "能量守恒定律",
        "description": "所有玩家选择一张手牌并丢弃，或每位玩家抽一张牌",
        "effect_type": "mass_discard_or_draw",
        "pressure": False,
        "is_basic": True,
        "choices": ["discard", "draw"],
    },
    "A9": {
        "card_id": "A9",
        "name": "自爆卡车",
        "description": "选择一张手牌并丢弃",
        "effect_type": "self_discard",
        "pressure": False,
        "is_basic": True,
    },
    "A10": {
        "card_id": "A10",
        "name": "传奇",
        "description": "猜测这局游戏赢或输，若猜对，下一局获得一张额外的[王]",
        "effect_type": "legend_gamble",
        "pressure": False,
        "is_basic": True,
    },
    "A11": {
        "card_id": "A11",
        "name": "任意牌",
        "description": "此牌视作一张任意的非特殊牌",
        "effect_type": "wildcard_any",
        "pressure": False,
        "is_basic": True,
    },
    "A12": {
        "card_id": "A12",
        "name": "清扫者",
        "description": "揭示一张非特殊牌，所有玩家若有和此牌点数一样的则丢弃，重复至无牌被丢弃",
        "effect_type": "sweeper",
        "pressure": False,
        "is_basic": True,
    },
}


class BasicSpecialsMod(GameMod):
    """基础特殊牌模组"""

    @property
    def mod_id(self) -> str:
        return "basic_specials"

    @property
    def mod_name(self) -> str:
        return "基础特殊牌"

    @property
    def mod_description(self) -> str:
        return ("12 张基础特殊牌 (A1-A12): 乾坤大挪移、挪移大乾坤、"
                "追踪牌、武器牌、篡改牌、查询牌、时间管理大师、"
                "能量守恒定律、自爆卡车、传奇、任意牌、清扫者")

    def get_special_cards(self, count: int = 0) -> list:
        """返回所有 12 张基础特殊牌。

        Args:
            count: 若 > 0，则随机选取 count 张；若 =0，返回全部 12 张。
        """
        all_cards = [_make_special(cid) for cid in SPECIAL_CARD_DEFS]
        if count > 0 and count < len(all_cards):
            import random
            return random.sample(all_cards, count)
        return all_cards

    def get_card_def(self, card_id: str) -> dict | None:
        return SPECIAL_CARD_DEFS.get(card_id)
