"use client";

import React, { useEffect, useState } from "react";
import { Utensils, Search, Check, X, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { Dish } from "@/types";

interface QuickDishAvailabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function QuickDishAvailabilityModal({
  isOpen,
  onClose,
  onSuccess,
}: QuickDishAvailabilityModalProps) {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const fetchDishes = async () => {
    try {
      const res = await api.get<Dish[]>("/dishes");
      setDishes(res.data || []);
    } catch (err) {
      console.error("Failed to load dishes", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetchDishes();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredDishes = dishes.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleToggle = async (dish: Dish) => {
    setTogglingId(dish.id);
    const newStatus = !dish.is_available;
    try {
      await api.post(`/manager/dishes/${dish.id}/availability`, {
        is_available: newStatus,
        reason: newStatus ? "Restocked" : "Manager Quick Out-of-Stock Toggle",
      });
      setDishes((prev) =>
        prev.map((d) => (d.id === dish.id ? { ...d, is_available: newStatus } : d))
      );
      onSuccess();
    } catch (err) {
      console.error("Failed to toggle dish availability", err);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121214] border border-gray-800 text-white rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-500/20 text-orange-400 rounded-2xl border border-orange-500/30">
              <Utensils size={24} />
            </div>
            <div>
              <h3 className="text-xl font-black text-white">Temporary Menu Controls</h3>
              <p className="text-xs text-gray-400">Quickly mark dishes unavailable or restocked</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-gray-900 text-gray-400 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dish by name..."
            className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-orange-500"
          />
        </div>

        {/* Dish List */}
        {loading ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center gap-2">
            <Loader2 size={28} className="animate-spin text-orange-500" />
            <span className="text-xs font-bold">Loading restaurant menu...</span>
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-800/60 no-scrollbar pr-1">
            {filteredDishes.length > 0 ? (
              filteredDishes.map((dish) => (
                <div key={dish.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-black text-white">{dish.name}</p>
                    <p className="text-[10px] text-gray-400 font-semibold">₹{dish.price} • {dish.dish_type}</p>
                  </div>
                  <button
                    onClick={() => handleToggle(dish)}
                    disabled={togglingId === dish.id}
                    className={`px-3.5 py-1.5 rounded-xl font-extrabold text-xs transition-all flex items-center gap-1.5 ${
                      dish.is_available
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/30"
                        : "bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-emerald-500/20 hover:text-emerald-400 hover:border-emerald-500/30"
                    }`}
                  >
                    {togglingId === dish.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : dish.is_available ? (
                      <>
                        <Check size={14} /> Available
                      </>
                    ) : (
                      <>
                        <X size={14} /> Unavailable
                      </>
                    )}
                  </button>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-gray-500">
                No matching dishes found.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
