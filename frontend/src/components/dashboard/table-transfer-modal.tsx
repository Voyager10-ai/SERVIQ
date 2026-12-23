"use client";

import React, { useState } from "react";
import { UserCheck, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import api from "@/lib/api";
import { StaffWorkload } from "@/types";

interface TableTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableId?: string | null;
  tableNumber?: string | null;
  currentWaiterName?: string | null;
  staffList: StaffWorkload[];
  onSuccess: () => void;
}

export function TableTransferModal({
  isOpen,
  onClose,
  tableId,
  tableNumber,
  currentWaiterName,
  staffList,
  onSuccess,
}: TableTransferModalProps) {
  const [selectedWaiterId, setSelectedWaiterId] = useState("");
  const [reason, setReason] = useState("Shift Change Handover");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWaiterId) {
      setError("Please select a target waiter.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      if (tableId) {
        // Individual Table Transfer
        await api.post(`/manager/tables/${tableId}/transfer`, {
          new_waiter_id: selectedWaiterId,
          reason,
        });
      } else {
        // Bulk Shift End Transfer
        await api.post(`/manager/shifts/end`, {
          target_waiter_id: selectedWaiterId,
          reason,
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Table transfer failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121214] border border-gray-800 text-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-orange-500/20 text-orange-400 rounded-2xl border border-orange-500/30">
            <UserCheck size={24} />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">
              {tableNumber ? `Transfer Table ${tableNumber}` : "Shift End Table Handover"}
            </h3>
            <p className="text-xs text-gray-400">
              {currentWaiterName ? `Currently assigned to ${currentWaiterName}` : "Reassign active tables to another waiter"}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl font-medium flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1.5 uppercase tracking-wider">
              Transfer To Waiter
            </label>
            <select
              value={selectedWaiterId}
              onChange={(e) => setSelectedWaiterId(e.target.value)}
              required
              className="w-full bg-gray-950 border border-gray-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-orange-500"
            >
              <option value="">-- Select Target Staff --</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.status.replace("_", " ")}) - {s.active_tables_count} Tables
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1.5 uppercase tracking-wider">
              Transfer Reason
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Shift Change, Break, Section Reassignment"
              required
              className="w-full bg-gray-950 border border-gray-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-gray-300 font-bold text-xs rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-xs rounded-xl shadow-lg transition-transform active:scale-95 flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <ArrowRight size={16} />
              )}
              Confirm Transfer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
