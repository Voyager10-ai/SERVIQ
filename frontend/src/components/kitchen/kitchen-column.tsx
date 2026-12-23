"use client";

import React from "react";
import { Order, OrderItem } from "@/types";
import { KitchenOrderCard } from "./kitchen-order-card";
import { Inbox, Flame, CheckCircle2 } from "lucide-react";

interface KitchenColumnProps {
  title: string;
  type: "new" | "preparing" | "ready";
  orders: Order[];
  onAccept?: (orderId: string) => void;
  onStartPreparing?: (orderId: string) => void;
  onMarkReady?: (orderId: string) => void;
  onItemStatusChange?: (orderId: string, itemId: string, status: string) => void;
  onCancelOrder?: (order: Order) => void;
  onItemUnavailable?: (order: Order, item: OrderItem) => void;
  onUpdatePriority?: (orderId: string, priority: string) => void;
}

export function KitchenColumn({
  title,
  type,
  orders,
  onAccept,
  onStartPreparing,
  onMarkReady,
  onItemStatusChange,
  onCancelOrder,
  onItemUnavailable,
  onUpdatePriority,
}: KitchenColumnProps) {
  let headerColor = "border-blue-500/40 bg-blue-950/30 text-blue-400";
  let countBadge = "bg-blue-500 text-black font-extrabold";
  let Icon = Inbox;

  if (type === "preparing") {
    headerColor = "border-orange-500/40 bg-orange-950/30 text-orange-400";
    countBadge = "bg-orange-500 text-black font-extrabold";
    Icon = Flame;
  } else if (type === "ready") {
    headerColor = "border-emerald-500/40 bg-emerald-950/30 text-emerald-400";
    countBadge = "bg-emerald-500 text-black font-extrabold";
    Icon = CheckCircle2;
  }

  return (
    <div className="flex-1 flex flex-col min-w-[320px] bg-[#0d0d0d] rounded-2xl border border-gray-800 overflow-hidden">
      {/* Column Header */}
      <div className={`p-4 border-b ${headerColor} flex items-center justify-between`}>
        <div className="flex items-center gap-2.5">
          <Icon size={20} />
          <h2 className="font-extrabold text-base uppercase tracking-wider text-white">
            {title}
          </h2>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${countBadge}`}>
          {orders.length}
        </span>
      </div>

      {/* Cards Scrollable Body */}
      <div className="flex-1 p-3 overflow-y-auto space-y-3 no-scrollbar">
        {orders.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center p-4 border border-dashed border-gray-800 rounded-xl text-gray-500">
            <Icon size={32} className="mb-2 opacity-30" />
            <p className="text-sm font-semibold text-gray-400">No {title.toLowerCase()}</p>
            <p className="text-xs text-gray-600">Orders will appear here in real-time</p>
          </div>
        ) : (
          orders.map((order) => (
            <KitchenOrderCard
              key={order.id}
              order={order}
              onAccept={onAccept}
              onStartPreparing={onStartPreparing}
              onMarkReady={onMarkReady}
              onItemStatusChange={onItemStatusChange}
              onCancelOrder={onCancelOrder}
              onItemUnavailable={onItemUnavailable}
              onUpdatePriority={onUpdatePriority}
            />
          ))
        )}
      </div>
    </div>
  );
}
