# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 在此仓库中工作时提供指导。

## 项目概览

Yaoza Cards — 一个基于 FastAPI 的多人卡牌游戏后端。支持多副标准扑克牌 + 特殊牌模组。核心规则为干瞪眼变体：玩家必须打出恰好比上一手高一级的牌，炸弹可压任何非炸弹。

## 常用命令

```bash
# 安装依赖
uv sync

# 启动开发服务器（端口 8000，热重载）
cd backend && uv run python main.py

# 添加依赖
uv add <package>

# 检查导入完整性
cd backend && uv run python -c "from mods import mod_registry; from mods.basic_specials import BasicSpecialsMod; from messages import *; print('OK')"
```

暂无测试或代码检查配置。

## 架构

```
backend/
  main.py           # FastAPI 应用入口，挂载 /ws WebSocket 和 /static
  schemas.py        # Pydantic 模型：Card、Player、RoomConfig、GameState
  game.py           # Deck（牌堆创建）+ RuleEngine（牌型识别、出牌校验）
  game_service.py   # 游戏流程编排（发牌、出牌、过牌、特殊牌效果）
  room_manager.py   # 房间生命周期管理 + 玩家连接管理
  ws_handler.py     # WebSocket 端点，action 路由分发
  messages.py       # 客户端/服务端消息的 Pydantic 模型定义
  mods/             # 模组系统
    __init__.py     # 导出 mod_registry, BasicSpecialsMod
    base.py         # GameMod 抽象基类 + ModEvent 事件枚举
    registry.py     # ModRegistry 全局注册表（单例）
    basic_specials.py  # 基础特殊牌模组 (A1-A12)
  static/           # 静态文件目录
```

## 核心概念

### 牌面大小排序

牌面顺序为 3–A–2–小王–大王，通过 `RANK_ORDER` 字典映射（0–14）。2 是仅次于百搭牌的第二大牌。

### 牌型 (`game.py` `HandType`)

- `single`：单张
- `pair`：对子（含百搭牌补齐）
- `triple`：三张（含百搭牌补齐）
- `bomb`：炸弹/四张（含百搭牌补齐）
- `straight`：顺子（长度 ≥3，百搭牌可填补空缺和向两端延伸）
- `special`：特殊牌（单张打出，非标准牌型）

### 出牌规则 (`game.py` `RuleEngine.can_beat`)

核心规则：出牌必须比上一手同类型牌恰好大一级。例外：
- 炸弹可以压任何非炸弹牌型
- A4 武器牌（压制型特殊牌）视为超级炸弹，可压非炸弹牌型
- 非压制型特殊牌可在任意出牌时机打出
- 百搭牌（大小王）作为 wildcard 参与对子/三张/炸弹/顺子，不可单独打出
- 纯百搭牌组合（无锚点牌）为非法

### Card 模型 (`schemas.py`)

```python
class Card(BaseModel):
    suit: Suit              # 花色（含 special="特殊牌"）
    rank: Rank              # 点数（含 special="★"）
    special_id: Optional[str] = None  # 特殊牌ID（None=普通牌）
    instance_id: str        # 唯一标识（UUID，多副牌场景必需）
```

- `__eq__` 按 `instance_id` 比较（保证多副牌时精确匹配）
- `matches_pattern()` 按 suit+rank+special_id 匹配（用于从手牌查找）
- 旧代码中的 `c in hand` 在跨 JSON 重建时需要改用 `_find_card_in_hand()` 辅助函数

### 多副牌 (`schemas.py` `RoomConfig.deck_count`)

支持 1-4 副完整扑克牌混用。每副 = 52 张标准牌 + 可选百搭牌（`joker_count` 可调）。特殊牌额外混入。

### 模组系统 (`mods/`)

模组是可插拔的游戏扩展。每个模组需继承 `GameMod` 基类并实现：
- `mod_id` / `mod_name`：元数据
- `get_special_cards(count)`：返回要混入牌堆的特殊牌
- `get_card_def(card_id)`：返回特殊牌效果定义
- 可选事件钩子：`on_game_start`, `on_card_played`, `on_card_drawn`, `on_turn_start` 等

已实现模组：
- **basic_specials**：12 张蓝色基础特殊牌（A1-A12），包括乾坤大挪移、武器牌、任意牌等

使用 `mod_registry` 全局单例管理模组注册和查询。

### 房间配置 (`schemas.py` `RoomConfig`)

```python
class RoomConfig(BaseModel):
    players_count: int          # 玩家数
    hand_size: int = 6          # [曜] 起始手牌
    virtual_hand_size: int = 5  # [虚] 起始手牌
    deck_count: int = 1         # 牌副数
    include_jokers: bool = True # 是否含百搭牌
    joker_count: int = 2        # 每副百搭牌数（预留）
    special_card_count: int = 0 # 特殊牌总数（0=模组默认）
    skill_card_count: int = 0   # 技能牌总数（预留）
    active_mods: List[str] = [] # 激活的模组ID列表
    mods_config: Dict = {}      # 模组参数
```

### 游戏流程

1. 玩家创建/加入房间 → 等待满员
2. 房主 start_game → 牌堆创建（含多副+特殊牌混入）→ 发牌（曜6张/虚5张）
3. 轮流操作：play_cards / pass → 摸牌
4. 特殊牌打出时触发对应效果（手牌轮转、抽牌、弃牌等）
5. 有玩家出完手牌 → game_over → 公布排名

### WebSocket action 列表

**客户端 → 服务端**: create_room, join_room, start_game, play_cards, pass, list_mods, ping

**服务端 → 客户端**: room_created, joined, player_joined, player_offline, game_started, your_turn, play_result, pass_draw, pass_no_draw, special_played, special_result, action_required, track_draw_result, game_over, game_state, error, pong, mod_list

## 关键模式

- 使用 `uv` 进行包管理，要求 Python 3.14+
- 所有模型均为 Pydantic v2（`BaseModel`）
- `Player.is_host` 表示"曜"（主机/房主角色）
- 花色和牌面为带中文标签的字符串枚举
- 游戏逻辑为纯 Python，与框架解耦
- `RuleEngine` 接受 `mods` 列表以支持模组扩展
- 房间操作受 `asyncio.Lock` 保护，防止并发冲突
- 特殊牌效果中需要客户端交互的（如 A5 篡改牌选择目标），通过 `action_required` 消息实现
