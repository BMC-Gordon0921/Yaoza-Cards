// hooks/use-websocket.ts — WebSocket 核心 hook

"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { setSendFn, clearSendFn } from "@/lib/api";

interface UseWebSocketOptions {
  url: string;
  onMessage: (type: string, payload: Record<string, unknown>) => void;
  onStatusChange?: (status: "disconnected" | "connecting" | "connected") => void;
  autoReconnect?: boolean;
  maxReconnectDelay?: number;
  pingInterval?: number;
}

interface UseWebSocketReturn {
  send: (action: string, data?: Record<string, unknown>) => void;
  status: "disconnected" | "connecting" | "connected";
  disconnect: () => void;
}

export function useWebSocket({
  url,
  onMessage,
  onStatusChange,
  autoReconnect = true,
  maxReconnectDelay = 30000,
  pingInterval = 25000,
}: UseWebSocketOptions): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const mountedRef = useRef(true);
  const [status, setStatus] = useState<"disconnected" | "connecting" | "connected">("disconnected");

  const updateStatus = useCallback(
    (s: "disconnected" | "connecting" | "connected") => {
      setStatus(s);
      onStatusChange?.(s);
    },
    [onStatusChange],
  );

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (pingTimerRef.current) {
      clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    updateStatus("connecting");
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) {
        ws.close();
        return;
      }
      updateStatus("connected");
      reconnectAttemptRef.current = 0;

      // Start ping interval
      pingTimerRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ action: "ping" }));
        }
      }, pingInterval);
    };

    ws.onmessage = (event) => {
      if (!mountedRef.current) return;
      try {
        const msg = JSON.parse(event.data);
        const type = msg.type;
        const payload = msg.payload ?? {};
        if (type) {
          onMessage(type, payload);
        }
      } catch {
        console.warn("Failed to parse WS message:", event.data);
      }
    };

    ws.onclose = () => {
      if (!mountedRef.current) return;
      clearTimers();
      updateStatus("disconnected");

      if (autoReconnect) {
        const delay = Math.min(1000 * 2 ** reconnectAttemptRef.current, maxReconnectDelay);
        reconnectAttemptRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      }
    };

    ws.onerror = () => {
      // onclose will be called after this
    };
  }, [url, onMessage, autoReconnect, maxReconnectDelay, pingInterval, clearTimers, updateStatus]);

  const disconnect = useCallback(() => {
    autoReconnect = false;
    clearTimers();
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    updateStatus("disconnected");
    clearSendFn();
  }, [clearTimers, updateStatus]);

  const send = useCallback((action: string, data?: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action, data: data ?? {} }));
    } else {
      console.warn("WebSocket not open, cannot send:", action);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    setSendFn(send);
    connect();

    return () => {
      mountedRef.current = false;
      clearSendFn();
      clearTimers();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect, clearTimers, send]);

  return { send, status, disconnect };
}
