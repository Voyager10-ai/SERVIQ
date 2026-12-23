"use client";

import React, { useState } from "react";
import { Order } from "@/types";
import { X, AlertOctagon } from "lucide-react";

interface CancelOrderModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmCancel: (orderId: string, reason: string) => void;
}

const PRESET_REASONS = [
  "Item Unavailable / Out of Stock",
  "Customer Cancelled Request",
  "Kitchen Issue / Equipment Failure",
  "Duplicate Order",
  "Manager Decision",
];

export function CancelOrderModal({
  order,
  isOpen,
  onClose,
  onConfirmCancel,
}: CancelOrderModalProps) {
  const [selectedReason, setSelectedReason] = useState(PRESET_REASONS[0]);
  const [customReason, setCustomReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !order) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = selectedReason === "Other" ? customReason : selectedReason;
    if (!finalReason.trim()) return;

    setIsSubmitting(true);
    onConfirmCancel(order.id, finalReason);
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-[#181818] border border-gray-800 rounded-3xl w-full max-w-md p-6 text-white shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center border border-red-500/30">
              <AlertOctagon size={22} />
            </div>
            <div>
              <h3 className="font-extrabold text-lg">Cancel Order #{order.order_number || order.id.slice(0, 4)}</h3>
              <p className="text-xs text-gray-400">Table {order.table_number} • Waiter: {order.waiter_name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Reason Selection */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
              Select Cancellation Reason (Required)
            </label>
            <div className="space-y-2">
              {PRESET_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setSelectedReason(reason)}
                  className={`w-full text-left p-3 rounded-xl text-xs font-bold transition-all border ${
                    selectedReason === reason
                      ? "bg-red-500/20 border-red-500 text-red-200"
                      : "bg-[#222222] border-gray-800 text-gray-300 hover:bg-gray-800"
                  }`}
                >
                  {reason}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setSelectedReason("Other")}
                className={`w-full text-left p-3 rounded-xl text-xs font-bold transition-all border ${
                  selectedReason === "Other"
                    ? "bg-red-500/20 border-red-500 text-red-200"
                    : "bg-[#222222] border-gray-800 text-gray-300 hover:bg-gray-800"
                }`}
              >
                Other Reason...
              </button>
            </div>

            {selectedReason === "Other" && (
              <textarea
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Enter specific cancellation reason..."
                required
                className="w-full mt-3 p-3 bg-[#111111] border border-gray-800 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                rows={3}
              />
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 font-bold rounded-xl text-xs text-gray-300 transition-all"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3 bg-red-600 hover:bg-red-700 font-extrabold rounded-xl text-xs text-white transition-all shadow-lg shadow-red-600/30 active:scale-98"
            >
              {isSubmitting ? "Cancelling..." : "Confirm Cancellation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
