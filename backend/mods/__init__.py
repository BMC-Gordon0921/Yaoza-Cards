# mods/__init__.py
"""曜杂牌模组系统。

模组是可插拔的游戏扩展，可以添加特殊牌、修改规则、添加事件钩子。

使用方式:
    from mods.registry import mod_registry
    from mods.basic_specials import BasicSpecialsMod

    # 注册模组（服务器启动时执行一次）
    mod_registry.register(BasicSpecialsMod())

    # 获取特殊牌混入牌堆
    cards = mod_registry.get_all_special_cards(["basic_specials"])
"""

from mods.base import GameMod, ModEvent
from mods.registry import ModRegistry, mod_registry
from mods.basic_specials import BasicSpecialsMod

__all__ = [
    "GameMod",
    "ModEvent",
    "ModRegistry",
    "mod_registry",
    "BasicSpecialsMod",
]
