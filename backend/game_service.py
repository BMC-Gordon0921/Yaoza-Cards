# game_service.py
import asyncio
import random
from typing import List, Optional
from fastapi import WebSocket
from schemas import GameState, Player, Card, RoomConfig, Suit, Rank
from room_manager import RoomManager
from game import Deck, RuleEngine, HandType
from mods.registry import mod_registry
from mods.basic_specials import BasicSpecialsMod, SPECIAL_CARD_DEFS
import logging

logger = logging.getLogger("game_service")

# 服务器启动时注册默认模组
if "basic_specials" not in [m["mod_id"] for m in mod_registry.list_mods()]:
    mod_registry.register(BasicSpecialsMod())


def _find_card_in_hand(hand: List[Card], target: Card) -> Optional[Card]:
    """在手中按花色+点数+特殊ID匹配一张牌（不依赖 instance_id）。

    用于从 WebSocket 接收的 JSON 重建 Card 对象后在手中查找对应牌。
    """
    for card in hand:
        if card.matches_pattern(target):
            return card
    return None


class GameService:
    def __init__(self, room_manager: RoomManager):
        self.manager = room_manager

    async def start_game(self, room_id: str):
        async with self.manager.get_lock(room_id):
            game = self.manager.rooms[room_id]
            if game.game_started:
                return

            config = game.config

            # 获取激活模组的特殊牌
            active_mod_ids = config.active_mods if config.active_mods else ["basic_specials"]
            special_cards = mod_registry.get_all_special_cards(
                active_mod_ids, count=config.special_card_count
            )

            # 初始化牌堆
            deck = Deck.create_full_deck(
                deck_count=config.deck_count,
                include_jokers=config.include_jokers,
                joker_count=config.joker_count,
                special_cards=special_cards,
            )

            # 发牌：[曜] 拿 hand_size 张，[虚] 拿 virtual_hand_size 张
            for i, player in enumerate(game.players):
                draw_count = config.hand_size if i == 0 else config.virtual_hand_size
                player.hand = [deck.pop() for _ in range(draw_count)]
                player.is_finished = False

            game.deck = deck
            game.discard_pile = []
            game.current_player_index = 0
            game.last_played = None
            game.last_player_id = None
            game.game_started = True
            game.game_over = False
            game.mod_state = {}

            # 触发模组 on_game_start 事件
            mods = mod_registry.get_all(active_mod_ids)
            game_dict = game.model_dump()
            for mod in mods:
                try:
                    mod.on_game_start(game_dict)
                except Exception as e:
                    logger.error(f"模组 '{mod.mod_id}' on_game_start 出错: {e}")

            # 通知玩家开始
            player_info_list = [self.manager._player_info(p) for p in game.players]
            for player in game.players:
                await self.manager.send_to_player(player.id, {
                    "type": "game_started",
                    "payload": {
                        "hand": [c.model_dump() for c in player.hand],
                        "current_player": game.players[game.current_player_index].name,
                        "deck_count": len(game.deck),
                        "players": player_info_list,
                    }
                })
            # 通知当前玩家出牌
            await self._notify_turn(game, active_mod_ids)

    async def handle_play(self, player_id: str, cards_data: list):
        game = self.manager.get_game_by_player(player_id)
        if not game or not game.game_started or game.game_over:
            return

        active_mod_ids = game.config.active_mods if game.config.active_mods else ["basic_specials"]

        async with self.manager.get_lock(game.room_id):
            player = next((p for p in game.players if p.id == player_id), None)
            if not player or player.seat != game.current_player_index:
                await self.manager.send_to_player(player_id, {
                    "type": "error", "payload": {"code": 101, "message": "还没轮到你"}
                })
                return

            # 从 JSON 构造卡牌对象
            played: List[Card] = []
            for c_dict in cards_data:
                card = Card(**c_dict)
                played.append(card)

            # 检查手牌是否包含这些牌（使用 matches_pattern 匹配）
            hand_copy = list(player.hand)
            matched: List[Card] = []
            for c in played:
                found = _find_card_in_hand(hand_copy, c)
                if found is None:
                    await self.manager.send_to_player(player_id, {
                        "type": "error", "payload": {"code": 102, "message": "手牌中没有这张牌"}
                    })
                    return
                hand_copy.remove(found)
                matched.append(found)

            # 规则校验
            mods = mod_registry.get_all(active_mod_ids)
            rule_engine = RuleEngine(
                special_cards_config=game.config.special_cards if game.config.special_cards else {},
                mods=mods,
            )

            if not self._is_valid_play(played, game.last_played, rule_engine):
                await self.manager.send_to_player(player_id, {
                    "type": "error", "payload": {"code": 103, "message": "出牌不符合规则"}
                })
                return

            # ── 检测并处理特殊牌效果 ──
            is_special_play = any(c.special_id is not None for c in played)
            if is_special_play:
                if len(played) == 1 and played[0].special_id:
                    await self._handle_special_play(
                        game, player, played[0], matched[0], active_mod_ids, mods
                    )
                    return
                else:
                    # 混合了特殊牌和普通牌 — 不合法
                    await self.manager.send_to_player(player_id, {
                        "type": "error", "payload": {"code": 103, "message": "特殊牌不能与普通牌混合打出"}
                    })
                    return

            # 从手牌中移除实际打出的牌（使用 matched 中的 instance_id 精确删除）
            for c in matched:
                player.hand.remove(c)

            # 将牌加入弃牌堆
            game.discard_pile.extend(matched)

            # 更新桌面状态
            game.last_played = played
            game.last_player_id = player_id

            # 广播出牌结果
            await self.manager.broadcast(game.room_id, {
                "type": "play_result",
                "payload": {
                    "player": player.name,
                    "cards": [c.model_dump() for c in played],
                    "next_player": None
                }
            })

            # 触发 on_card_played 事件
            game_dict = game.model_dump()
            for mod in mods:
                try:
                    mod.on_card_played(game_dict, player_id,
                                        [c.model_dump() for c in played])
                except Exception as e:
                    logger.error(f"模组 '{mod.mod_id}' on_card_played 出错: {e}")

            # 检查玩家是否出完
            if len(player.hand) == 0:
                player.is_finished = True
                await self._check_game_over(game)
                return

            # 推进到下一位玩家
            self._advance_to_next_player(game)
            if not game.game_over:
                await self._notify_turn(game, active_mod_ids)

    async def _handle_special_play(
        self, game: GameState, player: Player,
        played_card: Card, matched_card: Card,
        active_mod_ids: List[str], mods: list,
    ):
        """处理特殊牌打出效果。"""
        card_def = mod_registry.get_card_def(played_card.special_id, active_mod_ids)
        effect_type = card_def.get("effect_type", "") if card_def else ""

        logger.info(f"特殊牌效果触发: {card_def.get('name')} ({effect_type}) "
                     f"by {player.name}")

        # 从手牌中移除
        player.hand.remove(matched_card)
        game.discard_pile.append(matched_card)

        # 按效果类型分发
        if effect_type == "rotate_clockwise":
            await self._effect_rotate_hands(game, clockwise=True)
        elif effect_type == "rotate_counterclockwise":
            await self._effect_rotate_hands(game, clockwise=False)
        elif effect_type == "track_draw":
            await self._effect_track_draw(game, player)
        elif effect_type == "weapon_bomb":
            await self._effect_weapon_bomb(game, player, played_card, matched_card, active_mod_ids)
        elif effect_type == "swap_steal":
            await self._effect_swap_steal(game, player)
        elif effect_type == "peek_hand":
            await self._effect_peek_hand(game, player)
        elif effect_type == "recycle_discard":
            await self._effect_recycle_discard(game, player)
        elif effect_type == "mass_discard_or_draw":
            await self._effect_mass_discard_or_draw(game, player)
        elif effect_type == "self_discard":
            await self._effect_self_discard(game, player)
        elif effect_type == "legend_gamble":
            await self._effect_legend_gamble(game, player)
        elif effect_type == "wildcard_any":
            await self._effect_wildcard_any(game, player)
        elif effect_type == "sweeper":
            await self._effect_sweeper(game, player)
        else:
            logger.warning(f"未知特殊牌效果: {effect_type}")

        # 更新桌面状态
        game.last_played = [played_card]
        game.last_player_id = player.id

        # 广播特殊牌打出
        await self.manager.broadcast(game.room_id, {
            "type": "special_played",
            "payload": {
                "player": player.name,
                "card": played_card.model_dump(),
                "card_name": card_def.get("name", "") if card_def else "",
                "effect": effect_type,
                "description": card_def.get("description", "") if card_def else "",
            }
        })

        # 检查玩家是否出完（可能因效果弃掉了最后一张牌）
        if len(player.hand) == 0:
            player.is_finished = True
            await self._check_game_over(game)
            return

        # 需要等待客户端响应的效果不自动推进回合
        _PAUSING_EFFECTS = {
            "track_draw", "swap_steal", "peek_hand",
            "mass_discard_or_draw", "self_discard",
            "legend_gamble", "wildcard_any",
        }
        if effect_type in _PAUSING_EFFECTS:
            return  # 由 handle_action_response 负责推进

        # 推进
        self._advance_to_next_player(game)
        if not game.game_over:
            await self._notify_turn(game, active_mod_ids)

    # ── 特殊牌效果实现 ──────────────────────────────────────

    async def _effect_rotate_hands(self, game: GameState, clockwise: bool):
        """A1/A2: 所有玩家手牌轮转。"""
        players = [p for p in game.players if not p.is_finished]
        if len(players) < 2:
            return
        hands = [p.hand for p in players]
        if clockwise:
            hands = [hands[-1]] + hands[:-1]
        else:
            hands = hands[1:] + [hands[0]]
        for i, p in enumerate(players):
            p.hand = hands[i]

    async def _effect_track_draw(self, game: GameState, player: Player):
        """A3: 牌库顶摸3选1，余放底部。等待客户端选择。"""
        draw_count = min(3, len(game.deck))
        if draw_count == 0:
            return
        drawn = [game.deck.pop() for _ in range(draw_count)]
        if drawn:
            # 存储到 extra_data 等待客户端选择
            player.extra_data["track_draw_cards"] = drawn
            await self.manager.send_to_player(player.id, {
                "type": "action_required",
                "payload": {
                    "action": "track_draw",
                    "message": "请选择一张牌加入手牌（追踪牌效果）",
                }
            })
            # 通过 track_draw_result 发送供展示的牌（但先不发，等 action_required 的处理）

    async def _effect_weapon_bomb(self, game: GameState, player: Player,
                                   played_card: Card, matched_card: Card,
                                   active_mod_ids: List[str]):
        """A4: 武器牌 — 视为超级炸弹，直接压制。"""
        game.last_played = [played_card]
        game.last_player_id = player.id
        # 广播炸弹效果
        await self.manager.broadcast(game.room_id, {
            "type": "special_played",
            "payload": {
                "player": player.name,
                "card": played_card.model_dump(),
                "card_name": "武器牌",
                "effect": "weapon_bomb",
                "description": "打出武器牌视为炸弹，压制所有非炸弹牌型",
            }
        })

    async def _effect_swap_steal(self, game: GameState, player: Player):
        """A5: 篡改牌 — 抽对方1张+给对方1张。留待客户端交互。"""
        # 简化处理：通知客户端需要选择目标
        await self.manager.send_to_player(player.id, {
            "type": "action_required",
            "payload": {
                "action": "swap_steal",
                "message": "请选择一名目标玩家来进行篡改",
                "targets": [p.name for p in game.players if p.id != player.id and not p.is_finished],
            }
        })

    async def _effect_peek_hand(self, game: GameState, player: Player):
        """A6: 查询牌 — 随机查看目标3张手牌。留待客户端交互。"""
        await self.manager.send_to_player(player.id, {
            "type": "action_required",
            "payload": {
                "action": "peek_hand",
                "message": "请选择一名目标玩家来查看手牌",
                "targets": [p.name for p in game.players if p.id != player.id and not p.is_finished],
            }
        })

    async def _effect_recycle_discard(self, game: GameState, player: Player):
        """A7: 时间管理大师 — 从弃牌堆随机抽2张。"""
        if len(game.discard_pile) == 0:
            await self.manager.send_to_player(player.id, {
                "type": "special_result",
                "payload": {"effect": "recycle_discard", "cards": []}
            })
            return
        draw_count = min(2, len(game.discard_pile))
        drawn = random.sample(game.discard_pile, draw_count)
        for c in drawn:
            game.discard_pile.remove(c)
            player.hand.append(c)
        await self.manager.send_to_player(player.id, {
            "type": "special_result",
            "payload": {
                "effect": "recycle_discard",
                "cards": [c.model_dump() for c in drawn],
            }
        })

    async def _effect_mass_discard_or_draw(self, game: GameState, player: Player):
        """A8: 能量守恒定律 — 全体弃1或全体抽1。留待客户端选择。"""
        await self.manager.send_to_player(player.id, {
            "type": "action_required",
            "payload": {
                "action": "mass_discard_or_draw",
                "message": "选择: discard (全体弃1张) 或 draw (全体抽1张)",
                "choices": ["discard", "draw"],
            }
        })

    async def _effect_self_discard(self, game: GameState, player: Player):
        """A9: 自爆卡车 — 选择一张手牌并丢弃。留待客户端选择。"""
        await self.manager.send_to_player(player.id, {
            "type": "action_required",
            "payload": {
                "action": "self_discard",
                "message": "请选择一张手牌丢弃",
                "hand": [c.model_dump() for c in player.hand],
            }
        })

    async def _effect_legend_gamble(self, game: GameState, player: Player):
        """A10: 传奇 — 猜胜负，猜对下局额外获得一张王。"""
        await self.manager.send_to_player(player.id, {
            "type": "action_required",
            "payload": {
                "action": "legend_gamble",
                "message": "请猜测本局结果: win 或 lose",
                "choices": ["win", "lose"],
            }
        })

    async def _effect_wildcard_any(self, game: GameState, player: Player):
        """A11: 任意牌 — 视作任意非特殊牌。留待客户端选择。"""
        await self.manager.send_to_player(player.id, {
            "type": "action_required",
            "payload": {
                "action": "wildcard_any",
                "message": "请选择此牌代表的点数",
            }
        })

    async def _effect_sweeper(self, game: GameState, player: Player):
        """A12: 清扫者 — 揭示非特殊牌，全服弃同点数，循环至无弃牌。"""
        # 从牌堆中揭示一张非特殊牌
        revealed = None
        for card in game.deck:
            if card.special_id is None and not RuleEngine._is_joker(card):
                revealed = card
                break
        if not revealed:
            await self.manager.send_to_player(player.id, {
                "type": "special_result",
                "payload": {"effect": "sweeper", "cards": []}
            })
            return

        # 循环弃牌
        discarded_any = True
        total_discarded = 0
        while discarded_any:
            discarded_any = False
            for p in game.players:
                to_discard = [c for c in p.hand
                               if (c.special_id is None
                                   and not RuleEngine._is_joker(c)
                                   and c.rank == revealed.rank)]
                for c in to_discard:
                    p.hand.remove(c)
                    game.discard_pile.append(c)
                    total_discarded += 1
                    discarded_any = True

        await self.manager.broadcast(game.room_id, {
            "type": "special_result",
            "payload": {
                "effect": "sweeper",
                "revealed": revealed.model_dump(),
                "total_discarded": total_discarded,
            }
        })

    # ── 标准流程方法 ──────────────────────────────────────

    async def handle_pass(self, player_id: str):
        game = self.manager.get_game_by_player(player_id)
        if not game or not game.game_started or game.game_over:
            return
        async with self.manager.get_lock(game.room_id):
            player = next((p for p in game.players if p.id == player_id), None)
            if not player or player.seat != game.current_player_index:
                await self.manager.send_to_player(player_id, {
                    "type": "error", "payload": {"code": 101, "message": "还没轮到你"}
                })
                return

            drawn_card = None
            if game.deck:
                drawn_card = game.deck.pop()
                player.hand.append(drawn_card)
                # 发给当事人具体牌
                await self.manager.send_to_player(player_id, {
                    "type": "pass_draw",
                    "payload": {
                        "player": player.name,
                        "drawn_card": drawn_card.model_dump(),
                        "next_player": None
                    }
                })
                # 广播摸牌动作（不含牌面）
                await self.manager.broadcast(game.room_id, {
                    "type": "pass_draw",
                    "payload": {
                        "player": player.name,
                        "drawn_card": None,
                        "next_player": None
                    }
                }, exclude_player_id=player_id)
            else:
                await self.manager.broadcast(game.room_id, {
                    "type": "pass_no_draw",
                    "payload": {"player": player.name}
                })

            active_mod_ids = game.config.active_mods if game.config.active_mods else ["basic_specials"]
            self._advance_to_next_player(game)
            if not game.game_over:
                await self._notify_turn(game, active_mod_ids)

    def _advance_to_next_player(self, game: GameState):
        players = game.players
        current = game.current_player_index
        for offset in range(1, len(players)):
            idx = (current + offset) % len(players)
            if not players[idx].is_finished:
                game.current_player_index = idx
                return
        game.game_over = True

    async def _notify_turn(self, game: GameState, active_mod_ids: List[str]):
        player = game.players[game.current_player_index]
        mods = mod_registry.get_all(active_mod_ids)
        game_dict = game.model_dump()
        for mod in mods:
            try:
                mod.on_turn_start(game_dict, player.id)
            except Exception as e:
                logger.error(f"模组 '{mod.mod_id}' on_turn_start 出错: {e}")

        await self.manager.send_to_player(player.id, {
            "type": "your_turn",
            "payload": {
                "last_played": [c.model_dump() for c in (game.last_played or [])],
                "hand": [c.model_dump() for c in player.hand],
                "deck_count": len(game.deck)
            }
        })

    def _is_valid_play(self, played: List[Card],
                        last_played: Optional[List[Card]],
                        engine: RuleEngine) -> bool:
        if last_played is None or len(last_played) == 0:
            return engine.get_hand_type(played) is not None
        return engine.can_beat(played, last_played)

    async def _check_game_over(self, game: GameState):
        winner = next((p for p in game.players if p.is_finished), None)
        if winner:
            game.game_over = True
            game.winner_id = winner.id
            rankings = [{"name": p.name, "hand_count": len(p.hand)}
                         for p in game.players]
            await self.manager.broadcast(game.room_id, {
                "type": "game_over",
                "payload": {
                    "winner": winner.name,
                    "rankings": rankings
                }
            })

    # ── 客户端交互响应处理 ─────────────────────────────────

    async def handle_action_response(self, player_id: str, action_type: str, response: dict):
        """处理客户端对特殊牌效果的响应。"""
        game = self.manager.get_game_by_player(player_id)
        if not game or not game.game_started or game.game_over:
            return

        active_mod_ids = game.config.active_mods if game.config.active_mods else ["basic_specials"]

        async with self.manager.get_lock(game.room_id):
            player = next((p for p in game.players if p.id == player_id), None)
            if not player:
                return

            if action_type == "track_draw":
                await self._handle_track_draw_response(game, player, response)
            elif action_type == "swap_steal":
                await self._handle_swap_steal_response(game, player, response)
            elif action_type == "peek_hand":
                await self._handle_peek_hand_response(game, player, response)
            elif action_type == "mass_discard_or_draw":
                await self._handle_mass_discard_response(game, response)
            elif action_type == "self_discard":
                await self._handle_self_discard_response(game, player, response)
            elif action_type == "legend_gamble":
                await self._handle_legend_gamble_response(game, player, response)
            elif action_type == "wildcard_any":
                await self._handle_wildcard_any_response(game, player, response)

            # 检查游戏是否因效果而结束
            if game.game_over:
                return

            # 推进回合
            self._advance_to_next_player(game)
            if not game.game_over:
                await self._notify_turn(game, active_mod_ids)

    async def _handle_track_draw_response(self, game: GameState, player: Player, response: dict):
        """A3: 从3张中选择1张加入手牌，其余放回牌堆底部。"""
        chosen_id = response.get("chosen_instance_id")
        drawn_cards = player.extra_data.pop("track_draw_cards", [])
        chosen = None
        remaining = []
        for c in drawn_cards:
            if c.instance_id == chosen_id:
                chosen = c
            else:
                remaining.append(c)
        if chosen:
            player.hand.append(chosen)
        game.deck.extend(remaining)
        # 通知结果
        await self.manager.send_to_player(player.id, {
            "type": "track_draw_result",
            "payload": {
                "drawn": [c.model_dump() for c in drawn_cards],
                "chosen": chosen.model_dump() if chosen else None,
            }
        })

    async def _handle_swap_steal_response(self, game: GameState, player: Player, response: dict):
        """A5: 从目标随机抽1张，从自己手中选1张给对方。"""
        target_name = response.get("target")
        give_card_id = response.get("give_card_instance_id")
        target = next((p for p in game.players if p.name == target_name), None)
        if not target:
            return

        # 从目标手中随机抽1张
        if target.hand:
            stolen = random.choice(target.hand)
            target.hand.remove(stolen)
            player.hand.append(stolen)

        # 从自己手中选1张给对方
        if give_card_id:
            card_to_give = next((c for c in player.hand if c.instance_id == give_card_id), None)
            if card_to_give:
                player.hand.remove(card_to_give)
                target.hand.append(card_to_give)

        await self.manager.send_to_player(player.id, {
            "type": "special_result",
            "payload": {"effect": "swap_steal", "cards": [stolen.model_dump()] if target.hand else []}
        })

    async def _handle_peek_hand_response(self, game: GameState, player: Player, response: dict):
        """A6: 查看目标3张随机手牌。"""
        target_name = response.get("target")
        target = next((p for p in game.players if p.name == target_name), None)
        if not target or not target.hand:
            await self.manager.send_to_player(player.id, {
                "type": "special_result",
                "payload": {"effect": "peek_hand", "cards": []}
            })
            return

        sample_count = min(3, len(target.hand))
        revealed = random.sample(target.hand, sample_count)
        await self.manager.send_to_player(player.id, {
            "type": "special_result",
            "payload": {
                "effect": "peek_hand",
                "cards": [c.model_dump() for c in revealed],
                "target": target.name,
            }
        })

    async def _handle_mass_discard_response(self, game: GameState, response: dict):
        """A8: 全体弃1张 或 全体抽1张。"""
        choice = response.get("choice", "discard")
        if choice == "discard":
            # 每个玩家随机弃1张
            total = 0
            for p in game.players:
                if not p.is_finished and p.hand:
                    card = random.choice(p.hand)
                    p.hand.remove(card)
                    game.discard_pile.append(card)
                    total += 1
            await self.manager.broadcast(game.room_id, {
                "type": "special_result",
                "payload": {"effect": "mass_discard", "total_discarded": total}
            })
        else:
            # 每个玩家抽1张
            total = 0
            for p in game.players:
                if not p.is_finished and game.deck:
                    p.hand.append(game.deck.pop())
                    total += 1
            await self.manager.broadcast(game.room_id, {
                "type": "special_result",
                "payload": {"effect": "mass_draw", "total_drawn": total}
            })

    async def _handle_self_discard_response(self, game: GameState, player: Player, response: dict):
        """A9: 自选1张牌丢弃。"""
        card_id = response.get("card_instance_id")
        card = next((c for c in player.hand if c.instance_id == card_id), None)
        if card:
            player.hand.remove(card)
            game.discard_pile.append(card)
            await self.manager.send_to_player(player.id, {
                "type": "special_result",
                "payload": {"effect": "self_discard", "discarded": card.model_dump()}
            })
        # 检查是否出完
        if len(player.hand) == 0:
            player.is_finished = True
            await self._check_game_over(game)

    async def _handle_legend_gamble_response(self, game: GameState, player: Player, response: dict):
        """A10: 记录猜胜负。"""
        choice = response.get("choice", "win")
        player.extra_data["legend_gamble"] = choice
        await self.manager.send_to_player(player.id, {
            "type": "special_result",
            "payload": {"effect": "legend_gamble", "guess": choice}
        })

    async def _handle_wildcard_any_response(self, game: GameState, player: Player, response: dict):
        """A11: 转换特殊牌为指定花色点数，然后按普通牌处理。"""
        chosen_suit = response.get("suit")
        chosen_rank = response.get("rank")
        # 找到刚打出的特殊牌 (在 discard_pile 最后)
        # 实际上特殊牌已经从手牌移除，我们模拟为指定花色点数的普通牌
        await self.manager.send_to_player(player.id, {
            "type": "special_result",
            "payload": {"effect": "wildcard_any", "as_card": {"suit": chosen_suit, "rank": chosen_rank}}
        })

    async def _start_turn_timer(self, room_id: str, player_id: str,
                                  timeout: int = 30):
        try:
            await asyncio.sleep(timeout)
            async with self.manager.get_lock(room_id):
                game = self.manager.rooms[room_id]
                if game.current_player_index == next(
                    p.seat for p in game.players if p.id == player_id
                ):
                    await self.handle_pass(player_id)
        except asyncio.CancelledError:
            pass
