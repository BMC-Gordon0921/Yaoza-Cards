# mods/registry.py
"""模组注册表 — 全局模组管理器。

使用方式:
    from mods.registry import mod_registry
    from mods.basic_specials import BasicSpecialsMod
    mod_registry.register(BasicSpecialsMod())
"""

from typing import Dict, List, Optional
from mods.base import GameMod
from schemas import Card
import logging

logger = logging.getLogger("mod_registry")


class ModRegistry:
    """全局模组注册表（单例）。"""

    def __init__(self):
        self._mods: Dict[str, GameMod] = {}

    def register(self, mod: GameMod) -> None:
        """注册一个模组。"""
        if mod.mod_id in self._mods:
            logger.warning(f"模组 '{mod.mod_id}' 已存在，将被覆盖。")
        self._mods[mod.mod_id] = mod
        logger.info(f"模组已注册: {mod.mod_id} ({mod.mod_name}) v{mod.mod_version}")

    def unregister(self, mod_id: str) -> None:
        """移除一个模组。"""
        self._mods.pop(mod_id, None)
        logger.info(f"模组已移除: {mod_id}")

    def get(self, mod_id: str) -> Optional[GameMod]:
        """获取指定模组。"""
        return self._mods.get(mod_id)

    def get_all(self, mod_ids: List[str] | None = None) -> List[GameMod]:
        """获取多个模组。mod_ids 为 None 时返回全部已注册模组。"""
        if mod_ids is None:
            return list(self._mods.values())
        return [m for m in (self._mods.get(mid) for mid in mod_ids) if m is not None]

    def list_mods(self) -> List[dict]:
        """列出所有已注册模组的摘要信息。"""
        return [
            {
                "mod_id": m.mod_id,
                "name": m.mod_name,
                "version": m.mod_version,
                "description": m.mod_description,
            }
            for m in self._mods.values()
        ]

    def get_all_special_cards(self, mod_ids: List[str] | None = None,
                               count: int = 0) -> List[Card]:
        """从指定模组获取所有特殊牌。

        Args:
            mod_ids: 模组 ID 列表，None=全部已注册
            count: 期望的总特殊牌数量 (0=使用模组默认)
        """
        mods = self.get_all(mod_ids)
        cards: List[Card] = []
        for mod in mods:
            mod_cards = mod.get_special_cards(count)
            cards.extend(mod_cards)
        return cards

    def get_card_def(self, card_id: str, mod_ids: List[str] | None = None) -> dict | None:
        """从已注册模组中查找某张特殊牌的定义。"""
        mods = self.get_all(mod_ids)
        for mod in mods:
            info = mod.get_card_def(card_id)
            if info:
                return info
        return None

    def trigger_event(self, event_name: str, mod_ids: List[str] | None,
                       *args, **kwargs) -> None:
        """触发指定事件到所有激活的模组。

        Args:
            event_name: 事件方法名，如 'on_card_played'
            mod_ids: 激活的模组 ID 列表
            *args, **kwargs: 传递给事件钩子的参数
        """
        mods = self.get_all(mod_ids)
        for mod in mods:
            handler = getattr(mod, event_name, None)
            if handler and callable(handler):
                try:
                    handler(*args, **kwargs)
                except Exception as e:
                    logger.error(
                        f"模组 '{mod.mod_id}' 事件 '{event_name}' 处理出错: {e}"
                    )


# 全局注册表单例
mod_registry = ModRegistry()
