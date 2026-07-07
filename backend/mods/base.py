# mods/base.py
"""模组基类 — 所有游戏模组的抽象基类。

模组通过覆写事件钩子来修改游戏行为或添加新卡牌。

事件钩子命名约定：
- on_<event>: 事件发生时调用，可修改游戏状态
- 返回值: 对于 modify_ 前缀的钩子，返回值用于修改传入的数据
"""

from abc import ABC, abstractmethod
from typing import List, Optional, Any, Dict
from enum import StrEnum


class ModEvent(StrEnum):
    """模组可监听的事件类型。"""
    GAME_START = "game_start"
    GAME_END = "game_end"
    ROUND_START = "round_start"
    ROUND_END = "round_end"
    TURN_START = "turn_start"
    TURN_END = "turn_end"
    CARD_PLAYED = "card_played"
    CARD_DRAWN = "card_drawn"
    CARD_DISCARDED = "card_discarded"
    BEFORE_PLAY = "before_play"
    AFTER_PLAY = "after_play"


class GameMod(ABC):
    """游戏模组抽象基类。

    每个模组有唯一 mod_id，可覆写事件钩子来注入行为。
    """

    # ── 元数据（子类必须覆写）──

    @property
    @abstractmethod
    def mod_id(self) -> str:
        """模组唯一标识符，如 'basic_specials', 'warcraft'。"""
        ...

    @property
    @abstractmethod
    def mod_name(self) -> str:
        """模组显示名称，如 '基础特殊牌'。"""
        ...

    @property
    def mod_version(self) -> str:
        """模组版本号。"""
        return "1.0.0"

    @property
    def mod_description(self) -> str:
        """模组描述。"""
        return ""

    # ── 卡牌定义 ──

    def get_special_cards(self, count: int = 0) -> list:
        """返回要混入牌堆的特殊牌列表。

        Args:
            count: 期望的特殊牌数量 (0 = 使用模组默认值，即全部添加).
        """
        return []

    def get_card_def(self, card_id: str) -> dict | None:
        """返回某张特殊牌的定义信息。

        返回格式:
        {
            "card_id": "A1",
            "name": "乾坤大挪移",
            "description": "将所有玩家的手牌顺时针交换",
            "effect_type": "rotate_clockwise",
            "pressure": False,
            "is_basic": True,
            "counters": ["A2"],       # 可被这些牌抵消
        }
        """
        return None

    # ── 事件钩子（可选覆写）──

    def on_game_start(self, game_state: dict) -> None:
        """游戏开始时调用。game_state 为 GameState.model_dump()。"""

    def on_game_end(self, game_state: dict) -> None:
        """游戏结束时调用。"""

    def on_round_start(self, game_state: dict) -> None:
        """每回合开始时调用。"""

    def on_round_end(self, game_state: dict) -> None:
        """每回合结束时调用。"""

    def on_turn_start(self, game_state: dict, player_id: str) -> None:
        """轮到某玩家出牌时调用。"""

    def on_turn_end(self, game_state: dict, player_id: str) -> None:
        """某玩家回合结束时调用。"""

    def on_card_played(self, game_state: dict, player_id: str,
                        cards: list) -> None:
        """有牌被打出后调用。"""

    def on_card_drawn(self, game_state: dict, player_id: str,
                       card: dict) -> None:
        """有牌被抽取后调用。"""

    def on_card_discarded(self, game_state: dict, player_id: str,
                           card: dict) -> None:
        """有牌被弃置后调用。"""

    def before_play(self, game_state: dict, player_id: str,
                     cards: list) -> bool | None:
        """出牌前校验。返回 False 可阻止出牌，返回 True/None 允许。"""

    def modify_deck(self, deck: list) -> list:
        """在牌堆创建后、洗牌前修改牌堆。返回修改后的牌堆。"""
        return deck
