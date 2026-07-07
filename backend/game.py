import random
from enum import StrEnum
from typing import List, Optional, Tuple
from collections import Counter
from schemas import Card, Suit, Rank, RANK_ORDER, Player

# ── 牌型枚举 ──────────────────────────────────────────────

class HandType(StrEnum):
    SINGLE = 'single'
    PAIR = 'pair'
    TRIPLE = 'triple'
    BOMB = 'bomb'
    STRAIGHT = 'straight'
    SPECIAL = 'special'

# ── 牌堆 ──────────────────────────────────────────────────

class Deck:
    @staticmethod
    def create_full_deck(
        deck_count: int = 1,
        include_jokers: bool = True,
        joker_count: int = 2,
        special_cards: List[Card] | None = None,
    ) -> List[Card]:
        """创建一副或多副完整扑克牌，可选混入特殊牌。

        Args:
            deck_count: 使用的完整扑克牌副数 (1-4)
            include_jokers: 是否包含百搭牌
            joker_count: 每副牌的百搭牌数量 (默认 2: 小王+大王)
            special_cards: 要混入牌堆的特殊牌列表
        """
        cards: list[Card] = []
        standard_suits = [Suit.club, Suit.diamond, Suit.heart, Suit.spade]
        standard_ranks = [
            Rank.three, Rank.four, Rank.five, Rank.six, Rank.seven,
            Rank.eight, Rank.nine, Rank.ten, Rank.J, Rank.Q, Rank.K,
            Rank.A, Rank.two,
        ]

        for _ in range(deck_count):
            for suit in standard_suits:
                for rank in standard_ranks:
                    cards.append(Card(suit=suit, rank=rank))
            if include_jokers and joker_count >= 1:
                cards.append(Card(suit=Suit.joker_small, rank=Rank.joker_small))
            if include_jokers and joker_count >= 2:
                cards.append(Card(suit=Suit.joker_big, rank=Rank.joker_big))

        if special_cards:
            cards.extend(special_cards)

        random.shuffle(cards)
        return cards


# ── 规则引擎 ──────────────────────────────────────────────

class RuleEngine:
    def __init__(self, special_cards_config: dict = None, mods: list | None = None):
        # 注入特殊牌模组预留（兼容旧接口）
        self.special = special_cards_config or {}
        # 激活的模组列表
        self.mods = mods or []

    # ── helpers ──────────────────────────────────────────

    @staticmethod
    def _is_joker(card: Card) -> bool:
        """判断是否为百搭牌（大王或小王）。"""
        return card.rank in (Rank.joker_small, Rank.joker_big)

    @staticmethod
    def is_special_card(card: Card) -> bool:
        """判断是否为特殊牌。"""
        return card.special_id is not None

    @staticmethod
    def is_standard_card(card: Card) -> bool:
        """判断是否为标准扑克牌（非特殊牌、非百搭牌）。"""
        return card.special_id is None and not RuleEngine._is_joker(card)

    def resolve_special_effect(self, card: Card) -> dict | None:
        """解析特殊牌的效果定义。

        从激活的模组中查找该特殊牌的效果信息。
        返回包含 name, description, effect_type 等信息的字典。
        """
        if not card.special_id:
            return None
        for mod in self.mods:
            if hasattr(mod, 'get_card_def'):
                info = mod.get_card_def(card.special_id)
                if info:
                    return info
        return None

    def is_pressure_special(self, card: Card) -> bool:
        """判断特殊牌是否为压制型（必须在出牌时压制上一手牌）。"""
        if not card.special_id:
            return False
        effect = self.resolve_special_effect(card)
        if effect:
            return effect.get("pressure", False)
        return False

    @staticmethod
    def _split_jokers(cards: List[Card]) -> Tuple[List[Card], List[Card]]:
        """分离百搭牌和普通牌，返回 (jokers, regulars)。"""
        jokers = [c for c in cards if RuleEngine._is_joker(c)]
        regulars = [c for c in cards if not RuleEngine._is_joker(c)]
        return jokers, regulars

    @staticmethod
    def _anchor_rank(cards: List[Card]) -> Optional[Rank]:
        """返回含百搭牌的牌组的锚点点数（用于对子/三张/炸弹比较）。
        前置条件：所有普通牌已保证同点数，直接取首张。
        """
        _, regulars = RuleEngine._split_jokers(cards)
        if not regulars:
            return None
        return regulars[0].rank

    @staticmethod
    def _straight_min_order(cards: List[Card]) -> int:
        """计算一副顺子的最小 RANK_ORDER 值（尽量向小端延伸百搭牌）。"""
        jokers, regulars = RuleEngine._split_jokers(cards)
        reg_orders = sorted([RANK_ORDER[c.rank] for c in regulars])
        gaps = 0
        for i in range(1, len(reg_orders)):
            diff = reg_orders[i] - reg_orders[i - 1] - 1
            if diff > 0:
                gaps += diff
        remaining = len(jokers) - gaps
        return reg_orders[0] - min(remaining, reg_orders[0])

    @staticmethod
    def _can_form_straight_from(regular_orders: List[int], w: int,
                                 start_order: int, length: int) -> bool:
        """检查能否构成起始 order 为 start_order、长度为 length 的顺子。
        regular_orders: 手牌中唯一点数的 RANK_ORDER 值列表（已去重）
        w: 可用百搭牌数量
        """
        end_order = start_order + length - 1
        if end_order > 12:  # 最大为 Rank.two (order 12)
            return False
        if start_order < 0:
            return False
        # 统计范围内已有的普通牌（去重）
        in_range_orders = [r for r in regular_orders
                           if start_order <= r <= end_order]
        if len(set(in_range_orders)) != len(in_range_orders):
            return False
        in_range = len(in_range_orders)
        needed = length - in_range
        return needed <= w and in_range >= 1  # 至少 1 张锚点牌

    # ── 牌型判定 ─────────────────────────────────────────

    def get_hand_type(self, cards: List[Card]) -> Optional[str]:
        """识别牌型，无法识别返回 None。"""
        n = len(cards)

        # 单张特殊牌 → SPECIAL
        if n == 1 and self.is_special_card(cards[0]):
            return HandType.SPECIAL

        # 过滤掉特殊牌 — 特殊牌不能参与普通牌型
        regular_only = [c for c in cards if not self.is_special_card(c)]
        if len(regular_only) != n:
            return None  # 特殊牌不能与普通牌混出

        match n:
            case 1:
                if self._is_joker(cards[0]):
                    return None  # 百搭牌不可单独出牌
                return HandType.SINGLE
            case 2:
                if self.is_pair(cards):
                    return HandType.PAIR
            case 3:
                if self.is_triple(cards):
                    return HandType.TRIPLE
                if self.is_straight(cards):
                    return HandType.STRAIGHT
            case 4:
                if self.is_bomb(cards):
                    return HandType.BOMB
                if self.is_straight(cards):
                    return HandType.STRAIGHT
            case _ if n >= 3:
                if self.is_straight(cards):
                    return HandType.STRAIGHT
        return None

    def is_pair(self, cards: List[Card]) -> bool:
        if len(cards) != 2:
            return False
        jokers, regulars = self._split_jokers(cards)
        if len(jokers) == 2:  # 纯百搭牌不合法
            return False
        if regulars:
            first_rank = regulars[0].rank
            if not all(c.rank == first_rank for c in regulars):
                return False
        return True

    def is_triple(self, cards: List[Card]) -> bool:
        if len(cards) != 3:
            return False
        jokers, regulars = self._split_jokers(cards)
        if len(jokers) == 3:  # 纯百搭牌不合法
            return False
        if regulars:
            first_rank = regulars[0].rank
            if not all(c.rank == first_rank for c in regulars):
                return False
        return True

    def is_bomb(self, cards: List[Card]) -> bool:
        if len(cards) != 4:
            return False
        jokers, regulars = self._split_jokers(cards)
        if len(jokers) == 4:  # 纯百搭牌不合法
            return False
        if regulars:
            first_rank = regulars[0].rank
            if not all(c.rank == first_rank for c in regulars):
                return False
        return True

    def is_straight(self, cards: List[Card]) -> bool:
        """顺子校验：长度 ≥3，百搭牌可填补空缺并向两端延伸。"""
        n = len(cards)
        if n < 3:
            return False
        jokers, regulars = self._split_jokers(cards)
        w = len(jokers)
        if w == n:  # 纯百搭牌不合法
            return False
        # 普通牌点数必须唯一
        reg_ranks = [c.rank for c in regulars]
        if len(set(reg_ranks)) != len(reg_ranks):
            return False
        sorted_orders = sorted([RANK_ORDER[r] for r in reg_ranks])
        # 计算内部空缺
        gaps = 0
        for i in range(1, len(sorted_orders)):
            diff = sorted_orders[i] - sorted_orders[i - 1] - 1
            if diff > 0:
                gaps += diff
        if gaps > w:
            return False
        remaining = w - gaps
        # 剩余百搭牌可向两端延伸，受 RANK_ORDER 边界约束
        min_order = sorted_orders[0]
        max_order = sorted_orders[-1]
        left_capacity = min_order   # 向小端最多延伸量（不能低于 3，order 0）
        right_capacity = 12 - max_order  # 向大端最多延伸量（不能超过 2，order 12）
        return remaining <= left_capacity + right_capacity

    # ── 出牌比较 ─────────────────────────────────────────

    def can_beat(self, hand: List[Card], last_played: List[Card]) -> bool:
        hand_type = self.get_hand_type(hand)
        if hand_type is None:
            return False
        last_type = self.get_hand_type(last_played)
        if last_type is None:
            return False

        # ── 特殊牌压制规则 ──
        # 压制型特殊牌（如 A4 武器牌）可以被任何牌型压制？不 — 规则书说炸弹不能压武器牌
        # A4 武器牌视为炸弹，且优先级高于普通炸弹。
        # 即：A4 > 普通炸弹 > 非炸弹牌型；炸弹对 A4 仍需 +1 规则。

        if hand_type == HandType.SPECIAL and last_type == HandType.SPECIAL:
            return self._can_special_beat(hand[0], last_played[0])

        if hand_type == HandType.SPECIAL:
            # 非压制特殊牌不能压任何牌；压制特殊牌按规则处理
            if self.is_pressure_special(hand[0]):
                # A4 武器牌：视为超级炸弹，可压任何非炸弹牌型
                if last_type != HandType.BOMB:
                    return True
                # 对上炸弹：仍需遵守 +1 规则（A4 比普通炸弹大）
                return True  # A4 > any normal bomb
            return False

        if last_type == HandType.SPECIAL:
            if self.is_pressure_special(last_played[0]):
                # 只有炸弹可以压 A4
                if hand_type == HandType.BOMB:
                    return True
                return False
            return True  # 非压制特殊牌可以被任何合法牌型压

        # ── 标准牌型压制规则 ──

        # 炸弹可以压任何非炸弹牌型
        if hand_type == HandType.BOMB and last_type != HandType.BOMB:
            return True
        if last_type == HandType.BOMB and hand_type != HandType.BOMB:
            return False

        # 不同牌型不可比较（炸弹已在上面处理）
        if hand_type != last_type:
            return False

        match hand_type:
            case HandType.SINGLE:
                return (RANK_ORDER[hand[0].rank]
                        == RANK_ORDER[last_played[0].rank] + 1)

            case HandType.PAIR | HandType.TRIPLE | HandType.BOMB:
                hand_rank = self._anchor_rank(hand)
                last_rank = self._anchor_rank(last_played)
                if hand_rank is None or last_rank is None:
                    return False
                return RANK_ORDER[hand_rank] == RANK_ORDER[last_rank] + 1

            case HandType.STRAIGHT:
                if len(hand) != len(last_played):
                    return False
                last_min = self._straight_min_order(last_played)
                target_min = last_min + 1
                hand_jokers, hand_regs = self._split_jokers(hand)
                hand_orders = [RANK_ORDER[c.rank] for c in hand_regs]
                return self._can_form_straight_from(
                    hand_orders, len(hand_jokers), target_min, len(hand)
                )

        return False

    def _can_special_beat(self, hand_special: Card,
                           last_special: Card) -> bool:
        """两张特殊牌之间的压制判定。"""
        # 查询两张特殊牌的定义
        hand_eff = self.resolve_special_effect(hand_special)
        last_eff = self.resolve_special_effect(last_special)
        if not hand_eff or not last_eff:
            return False
        # 非压制型不能压任何牌
        if not hand_eff.get("pressure", False):
            return False
        # A4 武器牌（pressure）可压非 pressure 特殊牌
        if not last_eff.get("pressure", False):
            return True
        # 两张都是压制型（如 A1 vs A2）：按互克规则
        counters = hand_eff.get("counters", [])
        if last_eff.get("card_id") in counters:
            return True
        return False

    # ── 出牌可行性 ───────────────────────────────────────

    def can_play(self, hand: List[Card],
                 last_played: Optional[List[Card]]) -> bool:
        if last_played is None or len(last_played) == 0:
            return len(hand) > 0  # 自由出牌
        last_type = self.get_hand_type(last_played)
        if last_type is None:
            return False
        possible_plays = self.get_all_possible_plays(hand, last_played)
        return len(possible_plays) > 0

    def get_all_possible_plays(self, hand: List[Card],
                                last_played: List[Card]) -> List[List[Card]]:
        last_type = self.get_hand_type(last_played)
        if last_type is None:
            return []
        results: List[List[Card]] = []

        # 特殊牌作为上次出牌：找到能压制的牌
        if last_type == HandType.SPECIAL:
            is_pressure = self.is_pressure_special(last_played[0])
            if is_pressure:
                # A4武器牌：炸弹可压，A4也可压A4
                for bomb in self.find_bombs(hand):
                    results.append(bomb)
                for card in hand:
                    if self.is_special_card(card) and self.is_pressure_special(card):
                        if self._can_special_beat(card, last_played[0]):
                            results.append([card])
            else:
                # 非压制特殊牌：任何合法牌型都可以压
                results.extend(self._find_all_legal_plays(hand))
            return results

        if last_type == HandType.BOMB:
            for bomb in self.find_bombs(hand):
                if self.can_beat(bomb, last_played):
                    results.append(bomb)
            return results

        if last_type == HandType.SINGLE:
            for card in hand:
                if self._is_joker(card) or self.is_special_card(card):
                    continue
                if self.can_beat([card], last_played):
                    results.append([card])
        elif last_type == HandType.PAIR:
            for pair in self.find_pairs(hand):
                if self.can_beat(pair, last_played):
                    results.append(pair)
        elif last_type == HandType.TRIPLE:
            for triple in self.find_triples(hand):
                if self.can_beat(triple, last_played):
                    results.append(triple)
        elif last_type == HandType.STRAIGHT:
            for straight in self.find_straights(hand, len(last_played)):
                if self.can_beat(straight, last_played):
                    results.append(straight)

        # 炸弹可以压任何非炸弹牌型
        for bomb in self.find_bombs(hand):
            results.append(bomb)

        # 压制型特殊牌（A4）可以压任何非炸弹非特殊牌
        for card in hand:
            if self.is_special_card(card) and self.is_pressure_special(card):
                if last_type not in (HandType.BOMB, HandType.SPECIAL):
                    results.append([card])

        return results

    def _find_all_legal_plays(self, hand: List[Card]) -> List[List[Card]]:
        """从手牌中找到所有合法出牌（用于自由出牌或压制非压制特殊牌）。"""
        results: List[List[Card]] = []
        seen = set()

        # 单张（排除百搭牌和特殊牌）
        for card in hand:
            if self._is_joker(card):
                continue
            if self.is_special_card(card):
                results.append([card])
            else:
                results.append([card])

        # 对子、三张、炸弹、顺子
        for pair in self.find_pairs(hand):
            key = tuple(sorted(c.instance_id for c in pair))
            if key not in seen:
                seen.add(key)
                results.append(pair)
        for triple in self.find_triples(hand):
            key = tuple(sorted(c.instance_id for c in triple))
            if key not in seen:
                seen.add(key)
                results.append(triple)
        for bomb in self.find_bombs(hand):
            key = tuple(sorted(c.instance_id for c in bomb))
            if key not in seen:
                seen.add(key)
                results.append(bomb)
        for straight in self.find_straights(hand):
            key = tuple(sorted(c.instance_id for c in straight))
            if key not in seen:
                seen.add(key)
                results.append(straight)

        return results

    # ── 牌型查找 ─────────────────────────────────────────

    def find_pairs(self, hand: List[Card]) -> List[List[Card]]:
        jokers, regulars = self._split_jokers(hand)
        w = len(jokers)
        results: List[List[Card]] = []
        seen_ranks = set()

        rank_counts = Counter(c.rank for c in regulars)
        for rank, count in rank_counts.items():
            if rank in seen_ranks:
                continue
            if count >= 2:
                # 纯普通牌对子
                cards_of_rank = [c for c in regulars if c.rank == rank][:2]
                results.append(cards_of_rank)
                seen_ranks.add(rank)
            if w >= 1 and count >= 1:
                # 1 普通 + 1 百搭
                card = next(c for c in regulars if c.rank == rank)
                results.append([card, jokers[0]])
                seen_ranks.add(rank)
        return results

    def find_triples(self, hand: List[Card]) -> List[List[Card]]:
        jokers, regulars = self._split_jokers(hand)
        w = len(jokers)
        results: List[List[Card]] = []
        seen_ranks = set()

        rank_counts = Counter(c.rank for c in regulars)
        for rank, count in rank_counts.items():
            if rank in seen_ranks:
                continue
            needed = 3
            cards: List[Card] = []
            reg_cards = [c for c in regulars if c.rank == rank][:needed]
            cards.extend(reg_cards)
            needed -= len(reg_cards)
            if needed > 0 and w >= needed and len(reg_cards) >= 1:
                cards.extend(jokers[:needed])
            if len(cards) == 3:
                results.append(cards)
                seen_ranks.add(rank)
        return results

    def find_bombs(self, hand: List[Card]) -> List[List[Card]]:
        jokers, regulars = self._split_jokers(hand)
        w = len(jokers)
        results: List[List[Card]] = []
        seen_ranks = set()

        rank_counts = Counter(c.rank for c in regulars)
        for rank, count in rank_counts.items():
            if rank in seen_ranks:
                continue
            needed = 4
            cards: List[Card] = []
            reg_cards = [c for c in regulars if c.rank == rank][:needed]
            cards.extend(reg_cards)
            needed -= len(reg_cards)
            if needed > 0 and w >= needed and len(reg_cards) >= 1:
                cards.extend(jokers[:needed])
            if len(cards) == 4:
                results.append(cards)
                seen_ranks.add(rank)
        return results

    def find_straights(self, hand: List[Card],
                        length: int = None) -> List[List[Card]]:
        """从手牌中查找所有可能的顺子。百搭牌可填补空缺和向两端延伸。"""
        jokers, regulars = self._split_jokers(hand)
        w = len(jokers)
        reg_rank_set = set(c.rank for c in regulars)
        reg_orders = sorted([RANK_ORDER[r] for r in reg_rank_set])

        if not reg_orders and w == 0:
            return []

        results: List[List[Card]] = []
        if length:
            lengths = [length]
        else:
            max_len = len(reg_rank_set) + w
            lengths = range(3, max_len + 1)

        for L in lengths:
            if L < 3:
                continue
            min_start = max(0, reg_orders[0] - w) if reg_orders else 0
            max_start = min(12 - L + 1,
                            (reg_orders[-1] if reg_orders else 0) + w)
            for start in range(min_start, max_start + 1):
                end = start + L - 1
                if end > 12:
                    continue
                if not self._can_form_straight_from(reg_orders, w, start, L):
                    continue
                # 构造顺子：范围内的普通牌 + 所需百搭牌
                straight: List[Card] = []
                used_joker_idx = 0
                for order in range(start, end + 1):
                    found = False
                    for c in regulars:
                        if RANK_ORDER[c.rank] == order and c not in straight:
                            straight.append(c)
                            found = True
                            break
                    if not found:
                        if used_joker_idx < w:
                            straight.append(jokers[used_joker_idx])
                            used_joker_idx += 1
                if len(straight) == L:
                    results.append(straight)

        return results
