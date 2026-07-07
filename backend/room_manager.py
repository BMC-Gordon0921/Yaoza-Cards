# room_manager.py
import asyncio
import uuid
from typing import Dict, Optional, Set
from fastapi import WebSocket, WebSocketDisconnect
from schemas import GameState, Player, RoomConfig, Card
import logging

logger = logging.getLogger("room_manager")

class RoomManager:
    def __init__(self):
        # 房间映射
        self.rooms: Dict[str, GameState] = {}
        # 房间锁，防止并发修改冲突
        self.room_locks: Dict[str, asyncio.Lock] = {}
        # player_id -> WebSocket 连接
        self.connections: Dict[str, WebSocket] = {}
        # player_id -> room_id
        self.player_room: Dict[str, str] = {}
        # 离线玩家集合
        self.offline_players: Set[str] = set()

    def create_room(self, config: RoomConfig) -> str:
        # 如果指定了 invite_code，用它作为 room_id
        if config.invite_code:
            code = config.invite_code.strip().upper()
            if not code.isalnum() or len(code) < 4:
                raise ValueError("邀请码必须为至少4位字母或数字")
            if code in self.rooms:
                raise ValueError("邀请码已被使用")
            room_id = code
        else:
            room_id = self._generate_room_id()
        game = GameState(room_id=room_id, players=[], config=config)
        self.rooms[room_id] = game
        self.room_locks[room_id] = asyncio.Lock()
        logger.info(f"Room {room_id} created")
        return room_id

    async def join_room(self, room_id: str, player_name: str, ws: WebSocket, password: Optional[str] = None) -> Player:
        async with self.room_locks[room_id]:
            game = self.rooms[room_id]

            # 密码校验
            if game.config.password and game.config.password != password:
                raise ValueError("密码错误")

            if game.game_started:
                # 游戏已开始，检查是否重连
                existing = next((p for p in game.players if p.name == player_name and not p.is_online), None)
                if existing:
                    # 重连处理
                    existing.is_online = True
                    self.connections[existing.id] = ws
                    self.player_room[existing.id] = room_id
                    self.offline_players.discard(existing.id)
                    # 发送重连信息（当前状态）
                    await self._send_reconnect_state(existing, ws)
                    return existing
                else:
                    raise ValueError("游戏已开始且无同名离线玩家")
            if len(game.players) >= game.config.players_count:
                raise ValueError("房间已满")
            player_id = str(uuid.uuid4())
            seat = len(game.players)
            player = Player(id=player_id, name=player_name, seat=seat, is_online=True)
            game.players.append(player)
            self.connections[player_id] = ws
            self.player_room[player_id] = room_id
            # 广播加入消息（排除本人）
            await self.broadcast(room_id, {
                "type": "player_joined",
                "payload": {
                    "player_name": player_name,
                    "seat": seat,
                    "players": [self._player_info(p) for p in game.players]
                }
            }, exclude_player_id=player_id)
            # 发送给加入者自己的ID
            await self.send_to_player(player_id, {
                "type": "joined",
                "payload": {"player_id": player_id, "seat": seat}
            })
            return player

    async def handle_disconnect(self, player_id: str):
        """玩家WebSocket断开"""
        self.offline_players.add(player_id)
        room_id = self.player_room.get(player_id)
        if room_id:
            async with self.room_locks[room_id]:
                game = self.rooms[room_id]
                player = next((p for p in game.players if p.id == player_id), None)
                if player:
                    player.is_online = False
                # 广播玩家离线
                await self.broadcast(room_id, {
                    "type": "player_offline",
                    "payload": {"player_name": player.name if player else "unknown"}
                })
                # 如果游戏进行中，且当前轮到该玩家，设置超时自动跳过
                # 交给 GameService 处理，这里简单记录
                logger.info(f"Player {player_id} disconnected")

    async def send_to_player(self, player_id: str, message: dict):
        ws = self.connections.get(player_id)
        if ws and player_id not in self.offline_players:
            try:
                await ws.send_json(message)
            except Exception as e:
                logger.error(f"Send to {player_id} failed: {e}")
                await self.handle_disconnect(player_id)

    async def broadcast(self, room_id: str, message: dict, exclude_player_id: Optional[str] = None):
        game = self.rooms[room_id]
        for player in game.players:
            if player.id != exclude_player_id:
                await self.send_to_player(player.id, message)

    def _player_info(self, p: Player) -> dict:
        """构建玩家的公开信息（含手牌数）。"""
        return {
            "name": p.name,
            "seat": p.seat,
            "is_online": p.is_online,
            "is_finished": p.is_finished,
            "hand_count": len(p.hand),
        }

    async def _send_reconnect_state(self, player: Player, ws: WebSocket):
        """重连时发送当前游戏状态"""
        room_id = self.player_room[player.id]
        game = self.rooms[room_id]
        # 发送手牌
        await ws.send_json({
            "type": "game_state",
            "payload": {
                "hand": [c.model_dump() for c in player.hand],
                "last_played": [c.model_dump() for c in (game.last_played or [])],
                "current_player": game.players[game.current_player_index].name if game.game_started else None,
                "deck_count": len(game.deck),
                "players": [self._player_info(p) for p in game.players]
            }
        })

    def _generate_room_id(self) -> str:
        return uuid.uuid4().hex[:6].upper()

    # 辅助方法：通过player_id获取game
    def get_game_by_player(self, player_id: str) -> GameState:
        room_id = self.player_room[player_id]
        return self.rooms[room_id]

    # 获取房间锁
    def get_lock(self, room_id: str) -> asyncio.Lock:
        return self.room_locks[room_id]