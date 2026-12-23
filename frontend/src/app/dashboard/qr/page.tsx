"use client";

import { useEffect, useState } from "react";
import {
  QrCode,
  ExternalLink,
  Printer,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  Users,
  Search,
  Sparkles,
  CheckCircle2,
  Clock,
  MapPin,
  Bell,
  Utensils,
  Bot,
  ArrowRight,
  ShieldCheck,
  Smartphone
} from "lucide-react";
import api from "@/lib/api";
import { Table, Restaurant, Floor } from "@/types";

export default function DigitalDiningHubPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeFloorId, setActiveFloorId] = useState<string>("All");

  // Copy Feedback State
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Regeneration Modal State
  const [regeneratingTable, setRegeneratingTable] = useState<Table | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenSuccessMsg, setRegenSuccessMsg] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tablesRes, floorsRes, restRes] = await Promise.all([
        api.get<Table[]>("/tables"),
        api.get<Floor[]>("/floors"),
        api.get<Restaurant>("/restaurant/me"),
      ]);
      setTables(tablesRes.data || []);
      setFloors(floorsRes.data || []);
      setRestaurant(restRes.data || null);
    } catch (err) {
      console.error("Failed to load digital dining hub data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = (qrToken: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://serviq.app";
    const fullUrl = `${origin}/menu/${qrToken}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedToken(qrToken);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleRegenerateQR = async () => {
    if (!regeneratingTable) return;
    setIsRegenerating(true);
    setRegenSuccessMsg("");
    try {
      const res = await api.post(`/tables/${regeneratingTable.id}/regenerate-qr`);
      setRegenSuccessMsg(res.data.message || "QR Code regenerated successfully!");
      setTables((prev) =>
        prev.map((t) => (t.id === regeneratingTable.id ? { ...t, qr_token: res.data.new_token } : t))
      );
      setTimeout(() => {
        setRegeneratingTable(null);
        setRegenSuccessMsg("");
      }, 1800);
    } catch (err: any) {
      alert(err?.response?.data?.detail || "Failed to regenerate QR code. Please try again.");
    } finally {
      setIsRegenerating(false);
    }
  };

  const filteredTables = tables.filter((t) => {
    if (activeFloorId !== "All" && t.floor_id !== activeFloorId) return false;
    if (search) {
      const q = search.toLowerCase();
      const numMatch = t.table_number.toLowerCase().includes(q);
      const notesMatch = (t.notes || "").toLowerCase().includes(q);
      if (!numMatch && !notesMatch) return false;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-3">
        <Loader2 size={36} className="animate-spin text-orange-500" />
        <p className="text-sm font-bold text-gray-400">Loading Digital Dining Operations...</p>
      </div>
    );
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "https://serviq.app";

  return (
    <div className="h-full flex flex-col space-y-4 pt-1">
      
      {/* Header Operational Flow Banner */}
      <div className="bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-orange-500/5 border border-orange-500/20 rounded-[2rem] p-5 shadow-sm relative overflow-hidden shrink-0">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] bg-orange-500 text-white font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                <Smartphone size={12} /> Digital Dining System
              </span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-extrabold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> ServIQ Live Flow
              </span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">Digital Dining Hub & Operations</h1>
            <p className="text-xs text-gray-400 font-medium mt-0.5">
              Live customer menu interactions, table QR tokens, waiter call alerts & AI dining analytics.
            </p>
          </div>

          {/* Dining Workflow Visual Pipeline */}
          <div className="bg-black/60 border border-gray-800 p-3 rounded-2xl flex items-center gap-2 text-[10px] font-bold text-gray-300 overflow-x-auto no-scrollbar w-full lg:w-auto">
            <span className="flex items-center gap-1 bg-gray-900 px-2.5 py-1 rounded-xl text-orange-400 border border-gray-800 shrink-0">
              📱 Customer Scans Table QR
            </span>
            <ArrowRight size={12} className="text-gray-600 shrink-0" />
            <span className="flex items-center gap-1 bg-gray-900 px-2.5 py-1 rounded-xl text-amber-300 border border-gray-800 shrink-0">
              🍲 Browses Menu & AI
            </span>
            <ArrowRight size={12} className="text-gray-600 shrink-0" />
            <span className="flex items-center gap-1 bg-gray-900 px-2.5 py-1 rounded-xl text-emerald-300 border border-gray-800 shrink-0">
              🔔 Taps "Call Waiter"
            </span>
            <ArrowRight size={12} className="text-gray-600 shrink-0" />
            <span className="flex items-center gap-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-xl shrink-0">
              👨‍🍳 Waiter Takes Order
            </span>
          </div>
        </div>
      </div>

      {/* Operational Key Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 shrink-0">
        <div className="bg-[#141414] border border-gray-800 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Active Table QR Tokens</p>
            <p className="text-2xl font-black text-white mt-0.5">{tables.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center font-bold">
            <QrCode size={20} />
          </div>
        </div>

        <div className="bg-[#141414] border border-gray-800 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Tables Currently Seated</p>
            <p className="text-2xl font-black text-amber-400 mt-0.5">
              {tables.filter((t) => t.status === "Occupied").length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
            <Users size={20} />
          </div>
        </div>

        <div className="bg-[#141414] border border-gray-800 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Pending Waiter Calls</p>
            <p className="text-2xl font-black text-emerald-400 mt-0.5">0 Active</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
            <Bell size={20} />
          </div>
        </div>

        <div className="bg-[#141414] border border-gray-800 p-4 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">AI Assistant Mode</p>
            <p className="text-sm font-black text-purple-400 mt-1 flex items-center gap-1">
              <Bot size={14} /> Active & Guarded
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
            <Sparkles size={20} />
          </div>
        </div>
      </div>

      {/* Search & Floor Filters Bar */}
      <div className="bg-[#141414] border border-gray-800/80 rounded-2xl p-3 flex flex-col sm:flex-row justify-between items-center gap-3 shrink-0">
        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3.5 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search table number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-black/60 border border-gray-800 rounded-xl py-2 pl-10 pr-4 text-xs text-white placeholder:text-gray-500 outline-none focus:border-orange-500 transition-colors"
          />
        </div>

        {/* Floor Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs font-bold w-full sm:w-auto">
          <button
            onClick={() => setActiveFloorId("All")}
            className={`px-3 py-1.5 rounded-xl border transition-all whitespace-nowrap ${
              activeFloorId === "All"
                ? "bg-orange-500 text-white border-orange-500 shadow-md"
                : "bg-black/40 text-gray-400 border-gray-800 hover:text-white"
            }`}
          >
            All Floors ({tables.length})
          </button>
          {floors.map((f) => {
            const count = tables.filter((t) => t.floor_id === f.id).length;
            return (
              <button
                key={f.id}
                onClick={() => setActiveFloorId(f.id)}
                className={`px-3 py-1.5 rounded-xl border transition-all whitespace-nowrap ${
                  activeFloorId === f.id
                    ? "bg-orange-500 text-white border-orange-500 shadow-md"
                    : "bg-black/40 text-gray-400 border-gray-800 hover:text-white"
                }`}
              >
                {f.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Operational Table List */}
      <div className="flex-1 overflow-y-auto no-scrollbar bg-[#141414] border border-gray-800 rounded-3xl p-4">
        {filteredTables.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="pb-3 px-3">Table & Floor</th>
                  <th className="pb-3 px-3">Seating Capacity</th>
                  <th className="pb-3 px-3">Dining Status</th>
                  <th className="pb-3 px-3">QR Security Token</th>
                  <th className="pb-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60 font-medium">
                {filteredTables.map((table) => {
                  const floorName = floors.find((f) => f.id === table.floor_id)?.name || "Main Dining";
                  const qrUrl = `${origin}/menu/${table.qr_token}`;
                  const menuPath = `/menu/${table.qr_token}`;
                  const isCopied = copiedToken === table.qr_token;

                  return (
                    <tr key={table.id} className="hover:bg-black/40 transition-colors">
                      {/* Table & Floor */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center justify-center font-black text-sm">
                            {table.table_number}
                          </span>
                          <div>
                            <p className="font-bold text-white text-xs">Table {table.table_number}</p>
                            <p className="text-[10px] text-gray-400">{floorName}</p>
                          </div>
                        </div>
                      </td>

                      {/* Seating */}
                      <td className="py-3 px-3">
                        <span className="text-gray-300 font-bold flex items-center gap-1">
                          <Users size={12} className="text-amber-400" /> {table.capacity} Seater ({table.shape})
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3">
                        <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${
                          table.status === "Available"
                            ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                            : table.status === "Occupied"
                            ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                            : "bg-gray-800 text-gray-400 border-gray-700"
                        }`}>
                          {table.status}
                        </span>
                      </td>

                      {/* Token */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <code className="text-[11px] font-mono bg-black/60 px-2 py-0.5 rounded-md text-gray-400 border border-gray-800">
                            {table.qr_token}
                          </code>
                          <button
                            onClick={() => handleCopyLink(table.qr_token)}
                            className="p-1 text-gray-400 hover:text-white transition-colors"
                            title="Copy URL"
                          >
                            {isCopied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                          </button>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={menuPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl font-bold text-[11px] flex items-center gap-1 shadow-sm transition-transform hover:scale-105"
                          >
                            <ExternalLink size={12} /> Test Menu
                          </a>
                          <a
                            href={`/dashboard/tables/qr/${table.id}`}
                            className="px-2.5 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-xl font-bold text-[11px] flex items-center gap-1 transition-colors"
                          >
                            <Printer size={12} /> Print
                          </a>
                          <button
                            onClick={() => setRegeneratingTable(table)}
                            className="px-2.5 py-1.5 bg-gray-900 border border-gray-800 hover:border-amber-500/50 text-gray-400 hover:text-amber-300 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <RefreshCw size={12} /> Regenerate
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center space-y-3">
            <QrCode size={40} className="text-gray-600 mx-auto" />
            <h3 className="text-sm font-bold text-gray-300">No tables found matching filter</h3>
          </div>
        )}
      </div>

      {/* Regeneration Confirmation Modal */}
      {regeneratingTable && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-amber-500/40 rounded-3xl p-6 text-center space-y-4 max-w-sm shadow-2xl animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-inner">
              <RefreshCw size={28} className={isRegenerating ? "animate-spin" : ""} />
            </div>
            <div>
              <h3 className="font-black text-base text-white">Regenerate QR Token</h3>
              <p className="text-xs text-gray-300 leading-relaxed mt-1">
                Are you sure you want to regenerate the QR code for <span className="font-bold text-orange-400">Table {regeneratingTable.table_number}</span>?
              </p>
              <p className="text-[11px] text-amber-400/90 font-medium mt-1">
                ⚠️ The previous physical QR code will be invalidated immediately.
              </p>
            </div>

            {regenSuccessMsg ? (
              <div className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 p-3 rounded-2xl text-xs font-bold animate-pulse flex items-center justify-center gap-2">
                <CheckCircle2 size={16} /> {regenSuccessMsg}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={() => setRegeneratingTable(null)}
                  disabled={isRegenerating}
                  className="py-2.5 bg-gray-800 text-gray-300 rounded-xl font-bold text-xs hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRegenerateQR}
                  disabled={isRegenerating}
                  className="py-2.5 bg-amber-500 text-white rounded-xl font-black text-xs hover:bg-amber-600 shadow-md flex items-center justify-center gap-1"
                >
                  {isRegenerating ? <Loader2 size={14} className="animate-spin" /> : "Regenerate Now"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
