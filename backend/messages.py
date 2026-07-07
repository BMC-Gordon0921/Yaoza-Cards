# messages.py
from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
from schemas import Card

# ---------- 客户端 -> 服务端 ----------
class ClientMessage(BaseModel):
    action: str
    data: Optional[Dict[str, Any]] = None


class CreateRoomMsg(BaseModel):
    player_name: str
    config: Optional[Dict[str, Any]] = None


class JoinRoomMsg(BaseModel):
    room_id: str
    player_name: str


class PlayCardsMsg(BaseModel):
    cards: List[Card]


class PassMsg(BaseModel):
    pass


class StartGameMsg(BaseModel):
    pass


class PingMsg(BaseModel):
    pass


class ListModsMsg(BaseModel):
    pass


# ---------- 服务端 -> 客户端 ----------
class ServerMessage(BaseModel):
    type: str
    payload: Optional[Dict[str, Any]] = None


class RoomCreatedPayload(BaseModel):
    room_id: str


class JoinedPayload(BaseModel):
    player_id: str
    seat: int


class PlayerJoinedPayload(BaseModel):
    player_name: str
    seat: int
    players: List[dict]


class PlayerOfflinePayload(BaseModel):
    player_name: str


class GameStatePayload(BaseModel):
    hand: List[Card]
    last_played: Optional[List[Card]]
    current_player: Optional[str]
    deck_count: int
    players: List[dict]


class GameStartedPayload(BaseModel):
    hand: List[Card]
    current_player: str
    deck_count: int


class YourTurnPayload(BaseModel):
    last_played: Optional[List[Card]]
    hand: List[Card]
    deck_count: int


class PlayResultPayload(BaseModel):
    player: str
    cards: List[Card]
    next_player: Optional[str] = None


class PassDrawPayload(BaseModel):
    player: str
    drawn_card: Optional[Card] = None
    next_player: Optional[str] = None


class PassNoDrawPayload(BaseModel):
    player: str


class GameOverPayload(BaseModel):
    winner: str
    rankings: List[dict]


class ErrorPayload(BaseModel):
    code: int
    message: str


class ModInfoPayload(BaseModel):
    mod_id: str
    name: str
    version: str
    description: str


class ModListPayload(BaseModel):
    mods: List[dict]


class SpecialPlayedPayload(BaseModel):
    player: str
    card: dict
    card_name: str
    effect: str
    description: str


class ActionRequiredPayload(BaseModel):
    action: str
    message: str
    targets: Optional[List[str]] = None
    choices: Optional[List[str]] = None
    hand: Optional[List[dict]] = None


class SpecialResultPayload(BaseModel):
    effect: str
    cards: Optional[List[dict]] = None
    revealed: Optional[dict] = None
    total_discarded: Optional[int] = None


class TrackDrawResultPayload(BaseModel):
    drawn: List[dict]
    chosen: dict
