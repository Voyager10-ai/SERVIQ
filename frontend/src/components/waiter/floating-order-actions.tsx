"use client";

import React, { useState } from "react";
import {
  Plus,
  X,
  ShoppingBag,
  ChefHat,
  RefreshCw,
  Users,
  Utensils,
  ArrowRight,
  Check,
} from "lucide-react";
import { Table } from "@/types";
import api from "@/lib/api";

interface FloatingOrderActionsProps {
  tables: Table[];
  onSelectTableForOrder: (table: Table, guestCount?: number) => void;
  onRefresh: () => void;
}

export function FloatingOrderActions({
  tables,
  onSelectTableForOrder,
  onRefresh,
}: FloatingOrderActionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showTableSelect, setShowTableSelect] = useState(false);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [guestCount, setGuestCount] = useState<number>(4);

  const availableTables = tables.filter((t) => t.status === "Available");
  const occupiedTables = tables.filter((t) => t.status !== "Available");

  const handleOpenNewOrder = () => {
    setSelectedTable(null);
    setShowTableSelect(true);
  };

  const handlePickTable = (table: Table) => {
    setSelectedTable(table);
    setGuestCount(table.capacity || 4);
  };

  const handleConfirmGuestsAndOpenMenu = async () => {
    if (!selectedTable) return;

    try {
      // Update table capacity / guest count in backend
      await api.put(`/tables/${selectedTable.id}`, {
        table_number: selectedTable.table_number,
        floor_id: selectedTable.floor_id,
        capacity: guestCount,
        status: selectedTable.status === "Available" ? "Occupied" : selectedTable.status,
        shape: selectedTable.shape || "Rectangle",
        position_x: selectedTable.position_x || 0,
        position_y: selectedTable.position_y || 0,
        rotation: selectedTable.rotation || 0,
        width: selectedTable.width || 100,
        height: selectedTable.height || 100,
        notes: selectedTable.notes || null,
      });
    } catch (err) {
      console.error("Failed to update table guest count", err);
    }

    setShowTableSelect(false);
    setIsOpen(false);
    const updatedTable = { ...selectedTable, capacity: guestCount };
    onSelectTableForOrder(updatedTable, guestCount);
    setSelectedTable(null);
  };

  return (
    <>
      {/* Floating Action Speed Dial Container at Bottom-Right */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 select-none">
        {/* Expanded Options List */}
        {isOpen && (
          <div className="flex flex-col items-end gap-2.5 mb-1 animate-in fade-in slide-in-from-bottom-5 duration-200">
            {/* Action 1: Add New Order */}
            <button
              onClick={handleOpenNewOrder}
              className="group flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gray-900/80 backdrop-blur-xl border border-orange-500/40 text-white shadow-xl hover:bg-orange-500/20 hover:border-orange-500 transition-all duration-200 active:scale-95"
            >
              <span className="text-xs font-extrabold text-orange-300 group-hover:text-white transition-colors">
                Add / Take New Order
              </span>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/30 group-hover:scale-110 transition-transform">
                <ShoppingBag size={18} />
              </div>
            </button>

            {/* Action 2: Open Kitchen KDS */}
            <a
              href="/kitchen/dashboard"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gray-900/80 backdrop-blur-xl border border-gray-700/80 text-white shadow-xl hover:bg-gray-800 hover:border-orange-500/40 transition-all duration-200 active:scale-95"
            >
              <span className="text-xs font-bold text-gray-300 group-hover:text-white transition-colors">
                Open Kitchen KDS Board
              </span>
              <div className="w-9 h-9 rounded-xl bg-gray-800 border border-gray-700 text-orange-400 flex items-center justify-center group-hover:scale-110 group-hover:bg-orange-500 group-hover:text-white transition-all">
                <ChefHat size={18} />
              </div>
            </a>

            {/* Action 3: Refresh Dashboard */}
            <button
              onClick={() => {
                onRefresh();
                setIsOpen(false);
              }}
              className="group flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gray-900/80 backdrop-blur-xl border border-gray-700/80 text-white shadow-xl hover:bg-gray-800 transition-all duration-200 active:scale-95"
            >
              <span className="text-xs font-bold text-gray-300 group-hover:text-white transition-colors">
                Refresh Live Status
              </span>
              <div className="w-9 h-9 rounded-xl bg-gray-800 border border-gray-700 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <RefreshCw size={18} />
              </div>
            </button>
          </div>
        )}

        {/* Main Floating Trigger Button */}
        <button
          onClick={() => {
            setIsOpen(!isOpen);
            setShowTableSelect(false);
            setSelectedTable(null);
          }}
          className={`group relative flex items-center justify-center w-14 h-14 rounded-full backdrop-blur-xl border transition-all duration-300 shadow-2xl active:scale-90 ${
            isOpen
              ? "bg-red-500/80 border-red-400 text-white shadow-red-500/30 rotate-90"
              : "bg-orange-500/30 border-orange-500/60 text-white shadow-orange-500/30 hover:bg-orange-500/50 hover:scale-105 hover:border-orange-400"
          }`}
          title={isOpen ? "Close Quick Menu" : "Quick Actions — Add Order"}
        >
          <span className="absolute inset-0 rounded-full bg-orange-500/20 animate-ping pointer-events-none opacity-40"></span>
          {isOpen ? <X size={26} strokeWidth={2.5} /> : <Plus size={28} strokeWidth={2.5} />}
        </button>
      </div>

      {/* Quick Table & People Count Selection Modal */}
      {showTableSelect && (
        <div className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#141416] text-white border border-gray-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl space-y-4 p-6">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base flex items-center gap-2 text-white">
                  <ShoppingBag size={18} className="text-orange-400" />
                  <span>
                    {selectedTable ? `Table T${selectedTable.table_number} — Select Guest Count` : "Select Table to Take Order"}
                  </span>
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  {selectedTable ? "How many people are dining at this table?" : "Pick a table to start taking order"}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowTableSelect(false);
                  setSelectedTable(null);
                }}
                className="p-1.5 text-gray-400 hover:text-white rounded-xl hover:bg-gray-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* STEP 1: Pick Table if none selected */}
            {!selectedTable ? (
              <div className="space-y-4">
                {/* Available Tables */}
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Utensils size={14} /> Available Empty Tables ({availableTables.length})
                  </p>
                  {availableTables.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2.5 max-h-48 overflow-y-auto no-scrollbar">
                      {availableTables.map((tbl) => (
                        <button
                          key={tbl.id}
                          onClick={() => handlePickTable(tbl)}
                          className="p-3 bg-emerald-950/40 hover:bg-emerald-600/30 border border-emerald-500/40 hover:border-emerald-400 rounded-2xl text-left transition-all active:scale-95 group"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-black text-sm text-white">T{tbl.table_number}</span>
                            <span className="text-[10px] text-emerald-300 font-bold flex items-center gap-0.5">
                              <Users size={10} /> {tbl.capacity} Pax
                            </span>
                          </div>
                          <span className="text-[10px] text-emerald-400/90 font-medium block mt-1">
                            Select Table ➡️
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic py-2">No empty tables available right now.</p>
                  )}
                </div>

                {/* Occupied Tables */}
                {occupiedTables.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-gray-800">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Users size={14} /> Occupied / Active Tables ({occupiedTables.length})
                    </p>
                    <div className="grid grid-cols-3 gap-2 max-h-36 overflow-y-auto no-scrollbar">
                      {occupiedTables.map((tbl) => (
                        <button
                          key={tbl.id}
                          onClick={() => handlePickTable(tbl)}
                          className="p-2.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 rounded-xl text-left transition-all active:scale-95"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-gray-200">Table T{tbl.table_number}</span>
                            <ArrowRight size={12} className="text-gray-500" />
                          </div>
                          <span className="text-[9px] text-amber-400 font-medium block mt-0.5 truncate">
                            {tbl.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* STEP 2: Ask How Many People (Guest Count / Pax) */
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Users size={16} className="text-orange-400" /> Table T{selectedTable.table_number} Guest Count
                    </span>
                    <span className="text-sm font-black text-orange-400 bg-orange-500/10 border border-orange-500/20 px-3 py-1 rounded-full">
                      {guestCount} Guests (Pax)
                    </span>
                  </div>

                  {/* Stepper Controls */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setGuestCount(Math.max(1, guestCount - 1))}
                      className="w-12 h-12 rounded-2xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-white font-black text-xl flex items-center justify-center active:scale-95 shadow-md"
                    >
                      -
                    </button>

                    {/* Presets */}
                    <div className="flex-1 grid grid-cols-5 gap-2">
                      {[1, 2, 4, 6, 8].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setGuestCount(num)}
                          className={`py-3 rounded-2xl text-sm font-black border transition-all ${
                            guestCount === num
                              ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-400 shadow-lg shadow-orange-500/30 scale-105"
                              : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white"
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setGuestCount(guestCount + 1)}
                      className="w-12 h-12 rounded-2xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-white font-black text-xl flex items-center justify-center active:scale-95 shadow-md"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Confirm & Open Menu Button */}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTable(null)}
                    className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-gray-300 font-bold text-xs rounded-xl transition-colors"
                  >
                    ⬅️ Back to Tables
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmGuestsAndOpenMenu}
                    className="px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-xs sm:text-sm rounded-2xl shadow-xl shadow-orange-500/25 transition-transform active:scale-95 flex items-center gap-2"
                  >
                    <span>Confirm Guests ({guestCount}) & Open Menu</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
