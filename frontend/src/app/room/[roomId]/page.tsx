"use client";

import { useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useWebSocket } from "@/hooks/use-websocket";
import { useGameStore } from "@/stores/game-store";
import { useActionDialogStore } from "@/stores/action-dialog-store";
import { WaitingRoom } from "@/components/room/waiting-room";
import { GameBoard } from "@/components/game/game-board";
import { GameOverOverlay } from "@/components/game/game-over-overlay";
import { toast } from "sonner";
import { ERROR_MESSAGES } from "@/lib/constants";
import type {
  RoomCreatedPayload, JoinedPayload, PlayerJoinedPayload, PlayerOfflinePayload,
  GameStartedPayload, YourTurnPayload, PlayResultPayload, PassDrawPayload,
  PassNoDrawPayload, GameOverPayload, ErrorPayload, SpecialPlayedPayload,
  ActionRequiredPayload, SpecialResultPayload, TrackDrawResultPayload,
  GameStatePayload, ModListPayload, RoomInfoPayload,
} from "@/types/websocket";
import { getSpecialCardName } from "@/lib/special-card-defs";

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params.roomId as string;

  // Store access
  const playerName = useGameStore((s) => s.playerName);
  const setRoomId = useGameStore((s) => s.setRoomId);
  const setPlayerId = useGameStore((s) => s.setPlayerId);
  const setSeat = useGameStore((s) => s.setSeat);
  const setPlayers = useGameStore((s) => s.setPlayers);
  const setHand = useGameStore((s) => s.setHand);
  const addCardToHand = useGameStore((s) => s.addCardToHand);
  const setLastPlayed = useGameStore((s) => s.setLastPlayed);
  const setCurrentPlayer = useGameStore((s) => s.setCurrentPlayer);
  const setDeckCount = useGameStore((s) => s.setDeckCount);
  const setGameStarted = useGameStore((s) => s.setGameStarted);
  const setGameOver = useGameStore((s) => s.setGameOver);
  const setConnectionStatus = useGameStore((s) => s.setConnectionStatus);
  const setAvailableMods = useGameStore((s) => s.setAvailableMods);
  const clearSelection = useGameStore((s) => s.clearSelection);
  const openActionDialog = useActionDialogStore((s) => s.open);

  // Message handler
  const onMessage = useCallback(
    (type: string, payload: Record<string, unknown>) => {
      switch (type) {
        case "room_created": {
          const p = payload as unknown as RoomCreatedPayload;
          setRoomId(p.room_id);
          break;
        }
        case "joined": {
          const p = payload as unknown as JoinedPayload;
          setPlayerId(p.player_id);
          setSeat(p.seat);
          setRoomId(roomId);
          toast.success("成功加入房间");
          break;
        }
        case "player_joined": {
          const p = payload as unknown as PlayerJoinedPayload;
          setPlayers(p.players);
          toast.info(`${p.player_name} 加入了房间`);
          break;
        }
        case "player_offline": {
          const p = payload as unknown as PlayerOfflinePayload;
          toast.info(`${p.player_name} 断开了连接`);
          // Update player status
          const currentPlayers = useGameStore.getState().players;
          setPlayers(
            currentPlayers.map((pl) =>
              pl.name === p.player_name ? { ...pl, is_online: false } : pl
            )
          );
          break;
        }
        case "game_started": {
          const p = payload as unknown as GameStartedPayload;
          setHand(p.hand);
          setCurrentPlayer(p.current_player);
          setDeckCount(p.deck_count);
          setGameStarted(true);
          clearSelection();
          toast.success("游戏开始！");
          break;
        }
        case "your_turn": {
          const p = payload as unknown as YourTurnPayload;
          setHand(p.hand);
          setLastPlayed(p.last_played);
          setDeckCount(p.deck_count);
          setCurrentPlayer(playerName); // It's our turn
          clearSelection();
          break;
        }
        case "play_result": {
          const p = payload as unknown as PlayResultPayload;
          setLastPlayed(p.cards);
          break;
        }
        case "pass_draw": {
          const p = payload as unknown as PassDrawPayload;
          if (p.drawn_card) {
            addCardToHand(p.drawn_card);
          }
          if (p.next_player) {
            setCurrentPlayer(p.next_player);
          }
          break;
        }
        case "pass_no_draw": {
          const p = payload as unknown as PassNoDrawPayload;
          // No card drawn
          break;
        }
        case "special_played": {
          const p = payload as unknown as SpecialPlayedPayload;
          setLastPlayed([p.card]);
          toast.info(`${p.player} 打出了特殊牌: ${p.card_name}`);
          break;
        }
        case "action_required": {
          const p = payload as unknown as ActionRequiredPayload;
          openActionDialog({
            action: p.action as Parameters<typeof openActionDialog>[0]["action"],
            message: p.message,
            targets: p.targets,
            choices: p.choices,
            hand: p.hand,
          });
          break;
        }
        case "special_result": {
          const p = payload as unknown as SpecialResultPayload;
          if (p.total_discarded) {
            toast.info(`清扫者效果: 共弃置 ${p.total_discarded} 张牌`);
          }
          if (p.cards) {
            toast.info(`获得了 ${p.cards.length} 张牌`);
          }
          break;
        }
        case "track_draw_result": {
          const p = payload as unknown as TrackDrawResultPayload;
          openActionDialog({
            action: "track_draw",
            message: "请选择一张牌置入手牌",
            options: p.drawn,
          });
          break;
        }
        case "game_over": {
          const p = payload as unknown as GameOverPayload;
          setGameOver(p.winner, p.rankings);
          break;
        }
        case "game_state": {
          const p = payload as unknown as GameStatePayload;
          setHand(p.hand);
          setLastPlayed(p.last_played);
          setCurrentPlayer(p.current_player);
          setDeckCount(p.deck_count);
          setPlayers(p.players);
          setGameStarted(true);
          toast.info("已重新连接到游戏");
          break;
        }
        case "error": {
          const p = payload as unknown as ErrorPayload;
          const msg = ERROR_MESSAGES[p.code] ?? p.message;
          toast.error(`错误: ${msg}`);
          break;
        }
        case "pong": {
          // keepalive - no action needed
          break;
        }
        case "mod_list": {
          const p = payload as unknown as ModListPayload;
          setAvailableMods(p.mods);
          break;
        }
        case "room_info": {
          const p = payload as unknown as RoomInfoPayload;
          // Handle in JoinRoomDialog via store or event
          break;
        }
        default:
          console.log("Unknown message type:", type, payload);
      }
    },
    [
      roomId, playerName, setRoomId, setPlayerId, setSeat, setPlayers,
      setHand, addCardToHand, setLastPlayed, setCurrentPlayer, setDeckCount,
      setGameStarted, setGameOver, setConnectionStatus, setAvailableMods,
      clearSelection, openActionDialog,
    ]
  );

  // Connect WebSocket
  const wsUrl = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000/ws";
  const { send, status, disconnect } = useWebSocket({
    url: wsUrl,
    onMessage,
    onStatusChange: setConnectionStatus,
  });

  // Redirect to home if no player name
  useEffect(() => {
    if (!playerName) {
      router.replace("/");
    }
  }, [playerName, router]);

  const gameStarted = useGameStore((s) => s.gameStarted);
  const gameOver = useGameStore((s) => s.gameOver);

  return (
    <div className="flex-1 flex flex-col">
      {!gameStarted ? (
        <WaitingRoom />
      ) : (
        <GameBoard />
      )}
      {gameOver && <GameOverOverlay />}
    </div>
  );
}
