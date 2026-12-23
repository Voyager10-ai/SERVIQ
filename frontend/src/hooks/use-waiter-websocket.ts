"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { getToken } from "@/lib/auth";
import { Order } from "@/types";

export interface WaiterNotification {
  id: string;
  type: "accepted" | "preparing" | "ready" | "cancelled" | "item_unavailable";
  title: string;
  message: string;
  timestamp: string;
  order: Order;
}

export function useWaiterWebsocket(
  restaurantId?: string,
  onNotification?: (notification: WaiterNotification) => void
) {
  const [notifications, setNotifications] = useState<WaiterNotification[]>([]);
  const socketRef = useRef<WebSocket | null>(null);

  const connect = useCallback(() => {
    if (!restaurantId || typeof window === "undefined") return;

    const token = getToken();
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL.replace(/^http/, "ws").replace(/\/api$/, "")
      : "ws://localhost:8000";

    const wsUrl = `${host}/ws/restaurant/${restaurantId}/kitchen?token=${token || ""}`;

    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.event === "pong") return;

        const { event: evtType, data } = parsed;
        if (!data || !data.id) return;
        const order: Order = data;

        let notif: WaiterNotification | null = null;
        const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

        if (evtType === "order.accepted") {
          notif = {
            id: `${order.id}-accepted-${Date.now()}`,
            type: "accepted",
            title: `Order Accepted #${order.order_number || order.id.slice(0, 4)}`,
            message: `Kitchen accepted order for Table ${order.table_number}.`,
            timestamp: timeStr,
            order,
          };
        } else if (evtType === "order.ready") {
          notif = {
            id: `${order.id}-ready-${Date.now()}`,
            type: "ready",
            title: `Order READY for Table ${order.table_number}! 🛎️`,
            message: `Order #${order.order_number || order.id.slice(0, 4)} is ready for pickup.`,
            timestamp: timeStr,
            order,
          };
        } else if (evtType === "order.cancelled") {
          notif = {
            id: `${order.id}-cancelled-${Date.now()}`,
            type: "cancelled",
            title: `Order Cancelled #${order.order_number || order.id.slice(0, 4)}`,
            message: `Reason: ${order.cancellation_reason || "Cancelled by kitchen."}`,
            timestamp: timeStr,
            order,
          };
        }

        if (notif) {
          setNotifications((prev) => [notif!, ...prev].slice(0, 20));
          if (onNotification) onNotification(notif);
        }
      } catch (err) {
        console.error("Waiter WS parse error:", err);
      }
    };
  }, [restaurantId, onNotification]);

  useEffect(() => {
    connect();
    return () => {
      if (socketRef.current) socketRef.current.close();
    };
  }, [connect]);

  return { notifications, clearNotifications: () => setNotifications([]) };
}
