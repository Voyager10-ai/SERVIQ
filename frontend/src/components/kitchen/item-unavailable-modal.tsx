"use client";

import React, { useState } from "react";
import { Order, OrderItem } from "@/types";
import { X, AlertCircle } from "lucide-react";

interface ItemUnavailableModalProps {
  order: Order | null;
  item: OrderItem | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmUnavailable: (orderId: string, itemId: string, reason: string) => void;
}

export function ItemUnavailableModal({
  order,
  item,
  isOpen,
  onClose,
  onConfirmUnavailable,
}: ItemUnavailableModalProps) {
  const [reason, setReason] = useState("Ingredient Out of Stock");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !order || !item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    onConfirmUnavailable(order.id, item.id, reason);
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-[#181818] border border-gray-800 rounded-3xl w-full max-w-md p-6 text-white shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
              <AlertCircle size={22} />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Mark Item Unavailable</h3>
              <p className="text-xs text-gray-400">Order #{order.order_number || order.id.slice(0, 4)} • Table {order.table_number}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Selected Item Card */}
        <div className="bg-[#222222] border border-gray-800 rounded-2xl p-3 flex items-center justify-between">
          <div>
            <span className="text-orange-400 font-extrabold text-sm mr-2">{item.quantity}×</span>
            <span className="font-bold text-sm text-white">{item.dish_name}</span>
          </div>
          <span className="text-xs text-red-400 font-bold bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded-full">
            Unavailable
          </span>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
              Reason / Note for Waiter
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full p-3 bg-[#111111] border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-orange-500"
            >
              <option value="Ingredient Out of Stock">Ingredient Out of Stock</option>
              <option value="Dish Sold Out for Today">Dish Sold Out for Today</option>
              <option value="Kitchen Equipment Maintenance">Kitchen Equipment Maintenance</option>
              <option value="Special Prep Time Required">Special Prep Time Required</option>
            </select>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-300">
            ℹ️ Waiter <span className="font-bold">{order.waiter_name}</span> will be notified immediately to offer alternatives to the customer.
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 font-bold rounded-xl text-xs text-gray-300 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 font-extrabold rounded-xl text-xs text-white transition-all shadow-lg shadow-orange-500/30 active:scale-98"
            >
              {isSubmitting ? "Notifying..." : "Notify Waiter"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
