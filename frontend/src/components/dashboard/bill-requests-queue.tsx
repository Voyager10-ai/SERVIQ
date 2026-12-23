"use client";

import React, { useEffect, useState } from "react";
import { Receipt, Clock, Users, CheckCircle2, XCircle, ArrowRight, RefreshCw, AlertCircle } from "lucide-react";
import api from "@/lib/api";

export function BillRequestsQueue() {
  const [billRequests, setBillRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const fetchBillRequests = async () => {
    try {
      const res = await api.get("/table-sessions/bill-requests");
      setBillRequests(res.data.bill_requests || []);
    } catch (err) {
      console.error("Failed to load bill requests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBillRequests();
    const interval = setInterval(fetchBillRequests, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleStartBilling = async (sessionId: string) => {
    setActionId(sessionId);
    try {
      await api.post(`/table-sessions/${sessionId}/start-billing`);
      fetchBillRequests();
    } catch (err) {
      console.error("Failed to start billing:", err);
    } finally {
      setActionId(null);
    }
  };

  const handleCloseSession = async (sessionId: string) => {
    setActionId(sessionId);
    try {
      await api.post(`/table-sessions/${sessionId}/close`);
      fetchBillRequests();
    } catch (err) {
      console.error("Failed to close session:", err);
    } finally {
      setActionId(null);
    }
  };

  const handleCancelBillRequest = async (sessionId: string) => {
    setActionId(sessionId);
    try {
      await api.post(`/table-sessions/${sessionId}/cancel-bill-request`);
      fetchBillRequests();
    } catch (err) {
      console.error("Failed to cancel bill request:", err);
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="bg-gray-900/90 border border-gray-800 rounded-3xl p-5 space-y-4 shadow-2xl">
      <div className="flex items-center justify-between border-b border-gray-800 pb-3">
        <div>
          <h3 className="font-black text-base text-white flex items-center gap-2">
            <Receipt size={18} className="text-orange-400" />
            <span>Pending Bill Requests Queue</span>
          </h3>
          <p className="text-xs text-gray-400">Live dining sessions ready for billing calculation & closure</p>
        </div>
        <button
          onClick={fetchBillRequests}
          className="p-2 rounded-xl bg-gray-950 border border-gray-800 text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw size={14} className={loading ? "animate-spin text-orange-500" : ""} />
        </button>
      </div>

      {billRequests.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {billRequests.map((item) => (
            <div
              key={item.session_id}
              className="bg-black/60 border border-orange-500/30 rounded-2xl p-4 space-y-3 relative overflow-hidden"
            >
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30">
                    {item.status}
                  </span>
                  <h4 className="font-black text-lg text-white mt-1">
                    Table {item.table_number}
                  </h4>
                  <p className="text-[11px] text-gray-400">
                    Session #{item.session_number} • Waiter: {item.waiter_name}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-400 block font-semibold">Subtotal</span>
                  <span className="text-base font-black text-orange-400">₹{item.estimated_total}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 py-2 border-y border-gray-800/60 text-[11px] text-gray-300">
                <div className="flex items-center gap-1">
                  <Users size={12} className="text-orange-400" /> {item.guest_count} Guests
                </div>
                <div className="flex items-center gap-1">
                  <Clock size={12} className="text-amber-400" /> {item.duration_minutes}m Seated
                </div>
                <div className="flex items-center gap-1">
                  <Receipt size={12} className="text-purple-400" /> {item.orders_count} Orders
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-1">
                {item.status === "BILL_REQUESTED" && (
                  <button
                    onClick={() => handleStartBilling(item.session_id)}
                    disabled={actionId === item.session_id}
                    className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs rounded-xl transition-all shadow-md active:scale-95"
                  >
                    Start Billing
                  </button>
                )}
                <button
                  onClick={() => handleCloseSession(item.session_id)}
                  disabled={actionId === item.session_id}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1"
                >
                  <CheckCircle2 size={12} /> Close & Clean
                </button>
                <button
                  onClick={() => handleCancelBillRequest(item.session_id)}
                  disabled={actionId === item.session_id}
                  className="px-2.5 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl text-xs font-bold transition-all"
                  title="Cancel Bill Request (Resume Dining)"
                >
                  <XCircle size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 text-center text-xs text-gray-500 bg-black/30 rounded-2xl border border-gray-800/40">
          No pending bill requests right now.
        </div>
      )}
    </div>
  );
}
