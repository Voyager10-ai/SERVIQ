"use client";

import React, { useState } from "react";
import { Receipt, AlertTriangle, CheckCircle2, X, ShieldAlert, Clock, ArrowRight } from "lucide-react";
import { Table, TableSession } from "@/types";
import api from "@/lib/api";

interface BillRequestModalProps {
  table: Table | null;
  session: TableSession | null;
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

export function BillRequestModal({
  table,
  session,
  isOpen,
  onClose,
  onRefresh,
}: BillRequestModalProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unresolved, setUnresolved] = useState<any[]>([]);
  const [overrideReason, setOverrideReason] = useState("");
  const [showOverridePrompt, setShowOverridePrompt] = useState(false);

  if (!isOpen || !table || !session) return null;

  const handleRequestBill = async () => {
    setLoading(true);
    setErrorMsg(null);
    setUnresolved([]);
    try {
      await api.post(`/table-sessions/${session.id}/request-bill`);
      onRefresh();
      onClose();
    } catch (err: any) {
      if (err.response?.data?.detail) {
        const det = err.response.data.detail;
        if (typeof det === "object") {
          setErrorMsg(det.message || "Cannot request bill yet.");
          setUnresolved(det.unresolved_orders || []);
        } else {
          setErrorMsg(det);
        }
      } else {
        setErrorMsg("Failed to request bill.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleManagerOverride = async () => {
    if (!overrideReason.trim()) {
      alert("Please provide a reason for manager override.");
      return;
    }
    setLoading(true);
    try {
      await api.post(`/table-sessions/${session.id}/override-unresolved`, {
        reason: overrideReason.trim()
      });
      onRefresh();
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Manager override failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#121214] text-white border border-gray-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-gray-800 bg-gradient-to-r from-gray-900 via-[#18181b] to-gray-900 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400">
              <Receipt size={20} />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white">Request Bill — Table {table.table_number}</h3>
              <p className="text-xs text-gray-400">Session #{session.session_number} • {session.guest_count} Guests</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-gray-900 border border-gray-800 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {!errorMsg && !showOverridePrompt && (
            <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-4 text-xs space-y-2">
              <p className="font-extrabold text-white text-sm">Confirm Bill Request?</p>
              <p className="text-gray-300 leading-relaxed">
                Before sending Table {table.table_number} to billing, verify that all food and drink items have been served to the guests.
              </p>
            </div>
          )}

          {/* Validation Error & Unresolved Orders Warning */}
          {errorMsg && (
            <div className="bg-red-950/60 border border-red-500/40 rounded-2xl p-4 text-xs space-y-3">
              <div className="flex items-center gap-2 text-red-400 font-extrabold text-sm">
                <AlertTriangle size={18} />
                <span>{errorMsg}</span>
              </div>

              {unresolved.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-bold text-red-300 uppercase tracking-wider">Unresolved Orders / Preparing Items:</p>
                  {unresolved.map((item, i) => (
                    <div key={i} className="p-2 rounded-xl bg-black/40 border border-red-500/20 text-[11px] text-gray-200">
                      • {item.reason}
                    </div>
                  ))}
                </div>
              )}

              {!showOverridePrompt && (
                <button
                  onClick={() => setShowOverridePrompt(true)}
                  className="w-full py-2 bg-red-900/80 hover:bg-red-800 text-red-100 font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all mt-2"
                >
                  <ShieldAlert size={14} /> Request Manager Override
                </button>
              )}
            </div>
          )}

          {/* Manager Override Form */}
          {showOverridePrompt && (
            <div className="bg-amber-950/40 border border-amber-500/40 rounded-2xl p-4 text-xs space-y-3">
              <p className="font-extrabold text-amber-300 text-sm flex items-center gap-1.5">
                <ShieldAlert size={16} /> Manager Override Authorization
              </p>
              <p className="text-gray-300 text-[11px]">
                Provide an audit log reason to override pending orders and send Table {table.table_number} to billing immediately.
              </p>
              <textarea
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Reason (e.g. Customer requested cancellation of dessert)..."
                rows={2}
                className="w-full bg-black/60 border border-gray-700 rounded-xl p-2.5 text-xs text-white placeholder:text-gray-500 outline-none focus:border-amber-500"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleManagerOverride}
                  disabled={loading}
                  className="flex-1 py-2 bg-amber-500 hover:bg-amber-400 text-black font-extrabold rounded-xl transition-all"
                >
                  {loading ? "Processing..." : "Approve Override & Request Bill"}
                </button>
                <button
                  onClick={() => setShowOverridePrompt(false)}
                  className="px-3 py-2 bg-gray-900 text-gray-400 hover:text-white rounded-xl font-bold"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-gray-800 bg-gray-950/80 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-2xl bg-gray-900 border border-gray-800 text-gray-300 font-bold text-xs hover:text-white transition-all"
          >
            Close
          </button>
          {!showOverridePrompt && (
            <button
              onClick={handleRequestBill}
              disabled={loading}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/25 flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
            >
              <Receipt size={16} />
              <span>{loading ? "Requesting..." : "Confirm & Request Bill"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
