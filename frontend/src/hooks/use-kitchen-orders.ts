"use client";

import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { Order } from "@/types";
import { useKitchenWebsocket, WSEventMessage } from "@/hooks/use-kitchen-websocket";

interface UseKitchenOrdersOptions {
  restaurantId?: string;
  stationId?: string;
  sortBy?: "oldest" | "newest" | "priority" | "table";
  soundEnabled?: boolean;
  onNewOrderReceived?: () => void;
}

export function useKitchenOrders({
  restaurantId,
  stationId,
  sortBy = "oldest",
  soundEnabled = true,
  onNewOrderReceived,
}: UseKitchenOrdersOptions) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setIsLoading(true);
      setError(null);
      const params: Record<string, string> = { sort_by: sortBy };
      if (stationId && stationId !== "all") {
        params.station_id = stationId;
      }
      const { data } = await api.get("/kitchen/orders", { params });
      const fetchedOrders: Order[] = data.orders || [];

      setOrders((prev) => {
        if (prev.length > 0) {
          const hasNew = fetchedOrders.some(
            (newO) =>
              !prev.some((oldO) => oldO.id === newO.id) ||
              prev.some(
                (oldO) =>
                  oldO.id === newO.id &&
                  (newO.items?.length || 0) > (oldO.items?.length || 0)
              )
          );
          if (hasNew && onNewOrderReceived) {
            onNewOrderReceived();
          }
        }
        return fetchedOrders;
      });
    } catch (err: any) {
      console.error("Failed to fetch kitchen orders:", err);
      if (isInitial) {
        setError(err.response?.data?.detail || "Failed to load kitchen orders.");
      }
    } finally {
      if (isInitial) setIsLoading(false);
    }
  }, [stationId, sortBy, onNewOrderReceived]);

  const handleWebsocketMessage = useCallback(
    (msg: WSEventMessage) => {
      const { event, data } = msg;

      if (!data || !data.id) return;
      const updatedOrder: Order = data;

      if (
        event === "order.created" ||
        event === "order.confirmed" ||
        event === "order.updated"
      ) {
        let shouldPlaySound = false;

        setOrders((prev) => {
          const existingIndex = prev.findIndex((o) => o.id === updatedOrder.id);

          if (existingIndex === -1) {
            shouldPlaySound = true;
            return [updatedOrder, ...prev];
          } else {
            const oldOrder = prev[existingIndex];
            const hasNewItems = (updatedOrder.items?.length || 0) > (oldOrder.items?.length || 0);
            const isConfirmedNow =
              oldOrder.status !== "Order Confirmed" && updatedOrder.status === "Order Confirmed";

            if (hasNewItems || isConfirmedNow) {
              shouldPlaySound = true;
            }

            const updatedList = [...prev];
            updatedList[existingIndex] = updatedOrder;
            return updatedList;
          }
        });

        if (shouldPlaySound && onNewOrderReceived) {
          onNewOrderReceived();
        }
      } else if (
        event === "order.accepted" ||
        event === "order.preparing" ||
        event === "order.item_ready"
      ) {
        setOrders((prev) =>
          prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
        );
      } else if (event === "order.ready") {
        setOrders((prev) =>
          prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
        );
      } else if (
        event === "order.cancelled" ||
        event === "order.completed" ||
        updatedOrder.status === "Completed"
      ) {
        setOrders((prev) => prev.filter((o) => o.id !== updatedOrder.id));
      } else if (event === "PAYMENT_SUCCESS") {
        fetchOrders(false);
      }
    },
    [onNewOrderReceived]
  );

  const { status: wsStatus } = useKitchenWebsocket(restaurantId, handleWebsocketMessage);

  useEffect(() => {
    fetchOrders(true);
    // Silent auto-polling every 5 seconds
    const interval = setInterval(() => {
      fetchOrders(false);
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  return {
    orders,
    isLoading,
    error,
    wsStatus,
    refreshOrders: fetchOrders,
    setOrders,
  };
}
