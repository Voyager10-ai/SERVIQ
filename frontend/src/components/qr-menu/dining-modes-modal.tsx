"use client";

import { useState } from "react";
import { X, Sparkles, DollarSign, Users, ChevronRight, Zap, Heart, Briefcase, PartyPopper, Salad, Smile } from "lucide-react";

interface DiningModesModalProps {
  isOpen: boolean;
  onClose: () => void;
  guestCount: number;
  currency?: string;
  onApplyMode: (mode: string, budget?: number) => void;
}

export function DiningModesModal({
  isOpen,
  onClose,
  guestCount,
  currency = "₹",
  onApplyMode,
}: DiningModesModalProps) {
  const [selectedMode, setSelectedMode] = useState("Family Dinner");
  const [customBudget, setCustomBudget] = useState<string>("");

  if (!isOpen) return null;

  const MODES = [
    { id: "Quick Meal", label: "Quick Meal", icon: "⚡", desc: "Fast service snacks & quick bites" },
    { id: "Family Dinner", label: "Family Dinner", icon: "👨‍👩‍👧‍👦", desc: "Sharing platters & multi-course curries" },
    { id: "Couple's Dinner", label: "Couple's Dinner", icon: "💑", desc: "Romantic paired courses for 2" },
    { id: "Business Lunch", label: "Business Lunch", icon: "💼", desc: "Professional, balanced single portions" },
    { id: "Celebration", label: "Celebration", icon: "🎉", desc: "Chef specials, desserts & drinks" },
    { id: "Healthy Choice", label: "Healthy Choice", icon: "🥗", desc: "Nutritious, low calorie, light spices" },
    { id: "Kids Friendly", label: "Kids Friendly", icon: "🧸", desc: "Mild spice, fun bites & beverages" },
    { id: "Comfort Food", label: "Comfort Food", icon: "🍲", desc: "Rich curries, naan & sweet lassis" },
  ];

  const handleApply = () => {
    const budgetNum = customBudget ? parseFloat(customBudget) : undefined;
    onApplyMode(selectedMode, budgetNum);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#121212] text-white border border-gray-800/80 rounded-3xl w-full max-w-md flex flex-col overflow-hidden shadow-2xl relative">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-gray-900 via-black to-gray-900 p-4 border-b border-gray-800 flex items-center justify-between">
          <div>
            <h3 className="font-black text-sm text-white flex items-center gap-1.5">
              Personalized Dining Modes <Sparkles size={14} className="text-orange-400" />
            </h3>
            <p className="text-[10px] text-gray-400">
              Tailors meal combinations for {guestCount} guests based on your dining occasion & budget.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto no-scrollbar">
          
          {/* Modes Grid */}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase text-gray-400 tracking-wider">Select Dining Occasion</label>
            <div className="grid grid-cols-2 gap-2">
              {MODES.map((m) => {
                const isSelected = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMode(m.id)}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? "bg-gradient-to-r from-orange-500/20 to-amber-500/20 border-orange-500 ring-2 ring-orange-500/30"
                        : "bg-gray-900/60 border-gray-800 hover:border-gray-700"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-base">{m.icon}</span>
                      <span className="text-xs font-bold text-white">{m.label}</span>
                    </div>
                    <p className="text-[10px] text-gray-400 line-clamp-1">{m.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Budget Input (Optional) */}
          <div className="space-y-2 pt-1">
            <label className="text-xs font-black uppercase text-gray-400 tracking-wider flex items-center gap-1">
              <DollarSign size={12} className="text-orange-400" /> Target Budget (Optional)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-xs font-bold text-orange-400">{currency}</span>
              <input
                type="number"
                placeholder="e.g. 1500 (Enter amount)"
                value={customBudget}
                onChange={(e) => setCustomBudget(e.target.value)}
                className="w-full bg-gray-900 border border-gray-800 rounded-xl py-2.5 pl-8 pr-4 text-xs text-white placeholder:text-gray-500 outline-none focus:border-orange-500"
              />
            </div>
            
            {/* Quick Budget Chips */}
            <div className="flex gap-1.5 pt-1">
              {[800, 1500, 2500, 4000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCustomBudget(amt.toString())}
                  className="text-[10px] font-bold bg-black/60 border border-gray-800 hover:border-orange-500 text-gray-300 px-2.5 py-1 rounded-lg"
                >
                  {currency}{amt}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Footer Action */}
        <div className="p-3 bg-gray-950 border-t border-gray-800">
          <button
            onClick={handleApply}
            className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-black shadow-lg flex items-center justify-center gap-1.5"
          >
            <span>Get AI Menu Recommendation</span>
            <ChevronRight size={16} />
          </button>
        </div>

      </div>
    </div>
  );
}
