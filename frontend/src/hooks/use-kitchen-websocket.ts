"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { getToken } from "@/lib/auth";

export type WebSocketStatus = "connecting" | "connected" | "disconnected";

export interface WSEventMessage {
  event: string;
  data: any;
}

export function useKitchenWebsocket(
  restaurantId?: string,
  onMessage?: (msg: WSEventMessage) => void
) {
  const [status, setStatus] = useState<WebSocketStatus>("disconnected");
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    if (!restaurantId || typeof window === "undefined") return;

    const token = getToken();
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL.replace(/^http/, "ws").replace(/\/api$/, "")
      : "ws://localhost:8000";

    const wsUrl = `${host}/ws/restaurant/${restaurantId}/kitchen?token=${token || ""}`;

    setStatus("connecting");
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");

      // Ping interval to maintain keep-alive
      pingIntervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send("ping");
        }
      }, 25000);
    };

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.event === "pong") return;
        if (onMessage) {
          onMessage(parsed);
        }
      } catch (err) {
        console.error("Failed to parse WebSocket message:", err);
      }
    };

    ws.onclose = () => {
      setStatus("disconnected");
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      // Attempt auto-reconnect after 3 seconds
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, 3000);
    };

    ws.onerror = (error) => {
      console.error("WebSocket connection error:", error);
      ws.close();
    };
  }, [restaurantId, onMessage]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [connect]);

  return { status, reconnect: connect };
}
