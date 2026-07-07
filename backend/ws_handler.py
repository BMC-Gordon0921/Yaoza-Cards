# ws_handler.py
import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from room_manager import RoomManager
from game_service import GameService
from schemas import RoomConfig
from mods.registry import mod_registry

logger = logging.getLogger("ws_handler")
router = APIRouter()
manager = RoomManager()
game_service = GameService(manager)


@router.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    player_id = None
    try:
        while True:
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
                action = msg.get("action")
                data = msg.get("data", {})
            except Exception:
                await ws.send_json({
                    "type": "error",
                    "payload": {"code": 400, "message": "Invalid JSON"}
                })
                continue

            if action == "create_room":
                config_dict = data.get("config", {})
                # 填充默认值
                config_dict.setdefault("players_count", 4)
                config_dict.setdefault("hand_size", 6)
                if "virtual_hand_size" not in config_dict:
                    config_dict["virtual_hand_size"] = config_dict["hand_size"] - 1
                config = RoomConfig(**config_dict)
                room_id = manager.create_room(config)
                await ws.send_json({
                    "type": "room_created",
                    "payload": {"room_id": room_id}
                })

            elif action == "join_room":
                room_id = data["room_id"]
                player_name = data["player_name"]
                password = data.get("password")
                try:
                    player = await manager.join_room(room_id, player_name, ws, password)
                    player_id = player.id
                except ValueError as e:
                    await ws.send_json({
                        "type": "error",
                        "payload": {"code": 200, "message": str(e)}
                    })

            elif action == "start_game":
                if player_id:
                    room_id = manager.player_room[player_id]
                    await game_service.start_game(room_id)

            elif action == "play_cards":
                if player_id:
                    await game_service.handle_play(player_id, data.get("cards", []))

            elif action == "pass":
                if player_id:
                    await game_service.handle_pass(player_id)

            elif action == "list_mods":
                await ws.send_json({
                    "type": "mod_list",
                    "payload": {"mods": mod_registry.list_mods()}
                })

            elif action == "respond_action":
                if player_id:
                    await game_service.handle_action_response(
                        player_id,
                        data.get("action_type"),
                        data.get("response", {})
                    )

            elif action == "check_room":
                room_id = data.get("room_id")
                if room_id in manager.rooms:
                    room_config = manager.rooms[room_id].config
                    await ws.send_json({
                        "type": "room_info",
                        "payload": {
                            "exists": True,
                            "needs_password": bool(room_config.password),
                        }
                    })
                else:
                    await ws.send_json({
                        "type": "room_info",
                        "payload": {"exists": False, "needs_password": False}
                    })

            elif action == "ping":
                await ws.send_json({"type": "pong"})

            else:
                await ws.send_json({
                    "type": "error",
                    "payload": {"code": 404, "message": "Unknown action"}
                })

    except WebSocketDisconnect:
        if player_id:
            await manager.handle_disconnect(player_id)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        if player_id:
            await manager.handle_disconnect(player_id)
