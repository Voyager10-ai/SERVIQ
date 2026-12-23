"use client";

import React, { useState } from "react";
import { Order, OrderItem } from "@/types";
import { usePreparationTimer } from "@/hooks/use-preparation-timer";
import {
  Clock,
  Users,
  AlertTriangle,
  CheckCircle2,
  Play,
  Check,
  XCircle,
  Flame,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface KitchenOrderCardProps {
  order: Order;
  onAccept?: (orderId: string) => void;
  onStartPreparing?: (orderId: string) => void;
  onMarkReady?: (orderId: string) => void;
  onItemStatusChange?: (orderId: string, itemId: string, status: string) => void;
  onCancelOrder?: (order: Order) => void;
  onItemUnavailable?: (order: Order, item: OrderItem) => void;
  onUpdatePriority?: (orderId: string, priority: string) => void;
}

export function KitchenOrderCard({
  order,
  onAccept,
  onStartPreparing,
  onMarkReady,
  onItemStatusChange,
  onCancelOrder,
  onItemUnavailable,
  onUpdatePriority,
}: KitchenOrderCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  // Preparation wait time timer:
  // When an order is moved to Preparing or Accepted, timing starts from when preparation/acceptance began
  let startTime = order.confirmed_at || order.created_at;
  if (order.status === "Preparing") {
    startTime = order.preparation_started_at || order.accepted_at || order.updated_at || order.created_at;
  } else if (order.status === "Accepted") {
    startTime = order.accepted_at || order.preparation_started_at || order.updated_at || order.created_at;
  } else if (order.status === "Ready") {
    startTime = order.ready_at || order.preparation_started_at || order.updated_at || order.created_at;
  }

  const { formattedTime, alertLevel, minutes } = usePreparationTimer({
    startTimeISO: startTime,
    attentionThresholdMins: 15,
    delayedThresholdMins: 25,
  });

  const isNew = order.status === "Waiting for Order" || order.status === "Order Confirmed";
  const isAccepted = order.status === "Accepted";
  const isPreparing = order.status === "Preparing";
  const isReady = order.status === "Ready";

  // Card Border and Header glow based on alert level & priority
  let cardBorder = "border-gray-800 bg-[#121212]";
  let headerBg = "bg-[#1e1e1e]";
  let timerBadgeColor = "bg-gray-800 text-gray-200";

  if (alertLevel === "attention") {
    cardBorder = "border-amber-500/60 bg-[#1a160d] shadow-lg shadow-amber-500/10";
    headerBg = "bg-amber-950/40 text-amber-300 border-b border-amber-500/30";
    timerBadgeColor = "bg-amber-500 text-black font-bold animate-pulse";
  } else if (alertLevel === "delayed") {
    cardBorder = "border-red-500 bg-[#220c0c] shadow-xl shadow-red-500/20";
    headerBg = "bg-red-950/60 text-red-300 border-b border-red-500/40";
    timerBadgeColor = "bg-red-600 text-white font-bold animate-bounce";
  }

  if (order.priority === "urgent") {
    cardBorder += " ring-2 ring-purple-500 shadow-purple-500/30";
  } else if (order.priority === "high") {
    cardBorder += " ring-1 ring-orange-500";
  }

  return (
    <div className={`rounded-2xl border ${cardBorder} overflow-hidden transition-all duration-300 flex flex-col justify-between`}>
      {/* Top Card Header */}
      <div className={`p-3.5 ${headerBg} flex items-center justify-between`}>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold text-white tracking-tight">
              TABLE {order.table_number}
            </span>
            {order.priority === "urgent" && (
              <span className="bg-purple-600 text-white text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1">
                <Flame size={12} /> Urgent
              </span>
            )}
            {order.priority === "high" && (
              <span className="bg-orange-600 text-white text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full">
                High Priority
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
            <span className="font-semibold text-gray-300">#{order.order_number || order.id.slice(0, 4)}</span>
            <span className="flex items-center gap-1">
              <Users size={12} /> {order.guest_count || 2} Guests
            </span>
            <span>Waiter: {order.waiter_name}</span>
          </div>
        </div>

        {/* Live Wait Timer */}
        <div className="flex flex-col items-end gap-1">
          <div className={`px-2.5 py-1 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 ${timerBadgeColor}`}>
            <Clock size={14} />
            <span>{formattedTime}</span>
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-gray-400 hover:text-white transition-colors"
          >
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {/* Main Order Items Content */}
      {isExpanded && (
        <div className="p-4 space-y-3 flex-1">
          {/* Global Order Notes / Special Instructions */}
          {order.notes && (
            <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-2.5 text-xs text-amber-300 flex items-start gap-2">
              <AlertTriangle size={16} className="shrink-0 text-amber-400 mt-0.5" />
              <div>
                <span className="font-bold uppercase tracking-wider text-[10px] block text-amber-400">
                  Special Order Note
                </span>
                {order.notes}
              </div>
            </div>
          )}

          {/* Item List */}
          <div className="divide-y divide-gray-800">
            {order.items.map((item) => {
              const isItemReady = item.status === "Ready";
              const isItemCancelled = item.status === "Cancelled";

              return (
                <div
                  key={item.id}
                  className={`py-2.5 flex items-start justify-between gap-3 ${
                    isItemCancelled ? "opacity-40 line-through" : ""
                  }`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-gray-800 text-orange-400 font-extrabold text-sm flex items-center justify-center shrink-0">
                        {item.quantity}×
                      </span>
                      <span className={`font-bold text-sm text-white ${isItemReady ? "text-emerald-400 line-through" : ""}`}>
                        {item.dish_name}
                      </span>
                      {item.station_name && (
                        <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-gray-300">
                          {item.station_name}
                        </span>
                      )}
                    </div>

                    {/* Highly Visible Special Item Instructions */}
                    {item.special_instructions && (
                      <div className="mt-1 ml-8 bg-red-500/20 border border-red-500/50 text-red-200 font-semibold text-xs px-2.5 py-1 rounded-lg inline-block">
                        ⚠️ {item.special_instructions}
                      </div>
                    )}
                  </div>

                  {/* Individual Item Action Buttons */}
                  <div className="flex items-center gap-1">
                    {isItemReady ? (
                      <span className="text-emerald-400 text-xs font-bold flex items-center gap-1 px-2 py-1 bg-emerald-500/10 rounded-lg">
                        <CheckCircle2 size={14} /> Ready
                      </span>
                    ) : (
                      onItemStatusChange &&
                      !isItemCancelled && (
                        <button
                          onClick={() => onItemStatusChange(order.id, item.id, "Ready")}
                          className="px-2.5 py-1 bg-gray-800 hover:bg-emerald-600 text-gray-200 hover:text-white rounded-lg text-xs font-bold transition-all active:scale-95 flex items-center gap-1"
                          title="Mark item ready"
                        >
                          <Check size={14} /> Ready
                        </button>
                      )
                    )}

                    {onItemUnavailable && !isItemCancelled && !isItemReady && (
                      <button
                        onClick={() => onItemUnavailable(order, item)}
                        className="p-1 text-gray-500 hover:text-red-400 transition-colors"
                        title="Mark unavailable"
                      >
                        <XCircle size={16} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Card Action Footer */}
      <div className="p-3 border-t border-gray-800 bg-[#161616] flex items-center gap-2">
        {isNew && onAccept && (
          <button
            onClick={() => onAccept(order.id)}
            className="flex-1 py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold rounded-xl text-sm transition-all shadow-lg shadow-orange-500/20 active:scale-98 flex items-center justify-center gap-2"
          >
            <Check size={18} strokeWidth={3} /> ACCEPT ORDER
          </button>
        )}

        {isAccepted && onStartPreparing && (
          <button
            onClick={() => onStartPreparing(order.id)}
            className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold rounded-xl text-sm transition-all shadow-lg shadow-blue-500/20 active:scale-98 flex items-center justify-center gap-2"
          >
            <Play size={18} fill="currentColor" /> START PREPARING
          </button>
        )}

        {(isPreparing || isAccepted) && onMarkReady && (
          <button
            onClick={() => onMarkReady(order.id)}
            className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/20 active:scale-98 flex items-center justify-center gap-2"
          >
            <CheckCircle2 size={18} /> MARK READY
          </button>
        )}

        {isReady && (
          <div className="flex-1 py-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold rounded-xl text-xs text-center flex items-center justify-center gap-2">
            <CheckCircle2 size={16} /> Ready for Waiter Pickup
          </div>
        )}

        {onCancelOrder && !isReady && (
          <button
            onClick={() => onCancelOrder(order)}
            className="px-3 py-3 bg-gray-800 hover:bg-red-600/30 hover:text-red-400 text-gray-400 rounded-xl text-xs font-bold transition-all"
            title="Cancel order"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
