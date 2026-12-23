"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Loader2, ShieldCheck } from "lucide-react";
import api from "@/lib/api";

interface ClosingChecklistData {
  status: string;
  can_close: boolean;
  active_tables_count: number;
  active_orders_count: number;
  bill_requests_count: number;
  pending_cleaning_count: number;
  blocking_reasons: (string | null)[];
}

interface ClosingChecklistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmClose: () => void;
}

export function ClosingChecklistModal({
  isOpen,
  onClose,
  onConfirmClose,
}: ClosingChecklistModalProps) {
  const [data, setData] = useState<ClosingChecklistData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      api
        .get<ClosingChecklistData>("/manager/closing-check")
        .then(({ data }) => setData(data))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121214] border border-gray-800 text-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-2xl border ${
            data?.can_close ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-red-500/20 text-red-400 border-red-500/30"
          }`}>
            <ShieldCheck size={28} />
          </div>
          <div>
            <h3 className="text-xl font-black text-white">End-of-Day Operational Check</h3>
            <p className="text-xs text-gray-400">Verify all active sessions, orders, and table cleanups before closing</p>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center gap-3">
            <Loader2 size={32} className="animate-spin text-orange-500" />
            <span className="text-xs font-bold">Scanning active restaurant floor operations...</span>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Status Checklist Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                data?.active_tables_count === 0 ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300" : "bg-red-950/40 border-red-500/40 text-red-300"
              }`}>
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider opacity-80">Active Tables</p>
                  <p className="text-2xl font-black">{data?.active_tables_count}</p>
                </div>
                {data?.active_tables_count === 0 ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
              </div>

              <div className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                data?.active_orders_count === 0 ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300" : "bg-red-950/40 border-red-500/40 text-red-300"
              }`}>
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider opacity-80">Active Orders</p>
                  <p className="text-2xl font-black">{data?.active_orders_count}</p>
                </div>
                {data?.active_orders_count === 0 ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
              </div>

              <div className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                data?.bill_requests_count === 0 ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300" : "bg-amber-950/40 border-amber-500/40 text-amber-300"
              }`}>
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider opacity-80">Pending Bills</p>
                  <p className="text-2xl font-black">{data?.bill_requests_count}</p>
                </div>
                {data?.bill_requests_count === 0 ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
              </div>

              <div className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                data?.pending_cleaning_count === 0 ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300" : "bg-blue-950/40 border-blue-500/40 text-blue-300"
              }`}>
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider opacity-80">Pending Cleaning</p>
                  <p className="text-2xl font-black">{data?.pending_cleaning_count}</p>
                </div>
                {data?.pending_cleaning_count === 0 ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
              </div>
            </div>

            {/* Verdict Box */}
            {data?.can_close ? (
              <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-2xl text-xs font-bold leading-relaxed flex items-center gap-3">
                <CheckCircle2 size={24} className="shrink-0 text-emerald-400" />
                <span>All dining operations resolved! Restaurant is safe to complete closing procedures.</span>
              </div>
            ) : (
              <div className="p-4 bg-red-500/15 border border-red-500/30 text-red-300 rounded-2xl text-xs space-y-2">
                <div className="flex items-center gap-2 font-black text-sm text-red-400">
                  <AlertTriangle size={18} />
                  <span>Cannot Complete Closing Process</span>
                </div>
                <ul className="list-disc list-inside space-y-1 font-medium opacity-90">
                  {data?.blocking_reasons.filter(Boolean).map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-800">
          <button
            onClick={onClose}
            className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-gray-300 font-bold text-xs rounded-xl transition-colors"
          >
            Close Window
          </button>
          {data?.can_close && (
            <button
              onClick={onConfirmClose}
              className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-black text-xs rounded-xl shadow-lg transition-transform active:scale-95"
            >
              Set Restaurant Status to CLOSED
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
