from enum import Enum
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import uuid


class Suit(str, Enum):
    spade = "黑桃"
    heart = "红桃"
    club = "草花"
    diamond = "方片"
    joker_small = "小王"
    joker_big = "大王"
    special = "特殊牌"


class Rank(str, Enum):
    three = "3"
    four = "4"
    five = "5"
    six = "6"
    seven = "7"
    eight = "8"
    nine = "9"
    ten = "10"
    J = "J"
    Q = "Q"
    K = "K"
    A = "A"
    two = "2"
    joker_small = "S"
    joker_big = "B"
    special = "★"


RANK_ORDER: dict[Rank, int] = {
    Rank.three: 0,
    Rank.four: 1,
    Rank.five: 2,
    Rank.six: 3,
    Rank.seven: 4,
    Rank.eight: 5,
    Rank.nine: 6,
    Rank.ten: 7,
    Rank.J: 8,
    Rank.Q: 9,
    Rank.K: 10,
    Rank.A: 11,
    Rank.two: 12,
    Rank.joker_small: 13,
    Rank.joker_big: 14,
}


class Card(BaseModel):
    """一张游戏卡牌 — 可以是标准扑克牌或特殊牌。

    - 标准牌: special_id=None, suit/rank 为正常花色/点数
    - 特殊牌: special_id 非空 (如 "A1"), suit=Suit.special, rank=Rank.special
    - instance_id 保证每张牌可唯一标识（多副牌场景下必须）
    """
    suit: Suit
    rank: Rank
    special_id: Optional[str] = None
    instance_id: str = Field(default_factory=lambda: str(uuid.uuid4()))

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, Card):
            return False
        return self.instance_id == other.instance_id

    def __hash__(self) -> int:
        return hash(self.instance_id)

    def matches_pattern(self, other: "Card") -> bool:
        """按花色+点数+特殊ID匹配（用于从手牌中查找相同面值的牌）。"""
        return (
            self.suit == other.suit
            and self.rank == other.rank
            and self.special_id == other.special_id
        )


class Player(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    seat: int
    is_host: bool = False
    hand: List[Card] = []
    is_online: bool = True
    is_finished: bool = False
    extra_data: Dict[str, Any] = {}


class RoomConfig(BaseModel):
    """房间配置。

    - hand_size: [曜] 的起始手牌数
    - virtual_hand_size: [虚] 的起始手牌数，默认=hand_size-1
    - deck_count: 使用的完整扑克牌副数 (1-4)
    - include_jokers: 是否包含百搭牌 (大小王)
    - joker_count: 每副牌中百搭牌的数量 (预留，默认=2)
    - special_card_count: 要混入牌堆的特殊牌总数 (0=使用模组默认值)
    - skill_card_count: 要混入牌堆的技能牌总数 (预留，0=使用模组默认值)
    - active_mods: 此房间激活的模组 ID 列表
    - mods_config: 模组的自定义参数
    """
    players_count: int
    hand_size: int = 6
    virtual_hand_size: int = 5
    deck_count: int = 1
    include_jokers: bool = True
    joker_count: int = 2
    special_card_count: int = 0
    skill_card_count: int = 0
    # 兼容旧字段
    include_mods: bool = False
    mods: Dict[str, Any] = {}
    special_cards: Dict[str, Any] = {}
    # 新字段
    active_mods: List[str] = []
    mods_config: Dict[str, Any] = {}
    # 安全字段
    password: Optional[str] = None
    invite_code: Optional[str] = None


class GameState(BaseModel):
    room_id: str
    config: RoomConfig
    players: List[Player] = []
    deck: List[Card] = []
    discard_pile: List[Card] = []
    current_player_index: int = 0
    last_played: Optional[List[Card]] = None
    last_player_id: Optional[str] = None
    direction: int = 1
    game_started: bool = False
    game_over: bool = False
    winner_id: Optional[str] = None
    mod_state: Dict[str, Any] = {}
