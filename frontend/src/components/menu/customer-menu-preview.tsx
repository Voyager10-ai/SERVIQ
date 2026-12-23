"use client";

import { useState } from "react";
import { Category, Dish, Combo } from "@/types";
import { Search, Flame, Sparkles, Award, UtensilsCrossed, Clock, Check } from "lucide-react";
import { DishMedia } from "@/components/menu/dish-media";

interface CustomerMenuPreviewProps {
  categories: Category[];
  dishes: Dish[];
  combos: Combo[];
  restaurantName: string;
}

export function CustomerMenuPreview({ categories, dishes, combos, restaurantName }: CustomerMenuPreviewProps) {
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"All" | "Veg" | "Non Veg">("All");

  const activeCategories = categories.filter((c) => c.is_active);

  const filteredDishes = dishes.filter((d) => {
    if (!d.is_active) return false;
    if (selectedCatId && d.category_id !== selectedCatId) return false;
    if (filterType === "Veg" && d.dish_type !== "Veg" && d.dish_type !== "Vegan" && d.dish_type !== "Jain") return false;
    if (filterType === "Non Veg" && d.dish_type !== "Non Veg" && d.dish_type !== "Egg") return false;
    if (search && !d.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex flex-col items-center py-6">
      {/* Informational Header */}
      <div className="text-center mb-6 max-w-md">
        <span className="text-[10px] bg-orange-500/10 text-orange-400 border border-orange-500/20 px-3 py-1 rounded-full font-bold uppercase tracking-wider inline-block mb-2">
          Live Customer View Simulation
        </span>
        <h3 className="text-xl font-black text-white">Digital QR Menu Preview</h3>
        <p className="text-xs text-gray-400">
          This is exactly how your customers will see your digital menu on mobile devices with high-definition video clips.
        </p>
      </div>

      {/* Mobile Smartphone Frame */}
      <div className="w-[360px] h-[720px] bg-black border-[10px] border-gray-800 rounded-[3rem] shadow-2xl overflow-hidden flex flex-col relative border-t-[14px]">
        {/* Phone Speaker/Camera Notch */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-4 bg-gray-900 rounded-full z-50 flex items-center justify-center">
          <div className="w-3 h-3 rounded-full bg-black/60 border border-gray-800" />
        </div>

        {/* Digital Menu App Header */}
        <div className="bg-gradient-to-b from-gray-900 to-black p-4 pt-8 text-white border-b border-gray-800 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h4 className="font-extrabold text-base tracking-tight">{restaurantName}</h4>
              <p className="text-[10px] text-orange-400 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> Table 02 • Digital Menu
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-orange-500/20 text-orange-400 flex items-center justify-center text-sm font-bold border border-orange-500/30">
              🍴
            </div>
          </div>

          {/* Mobile Search Input */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search dishes, drinks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-gray-800/80 border border-gray-700/60 rounded-full py-1.5 pl-9 pr-3 text-xs text-white placeholder:text-gray-500 outline-none"
            />
          </div>

          {/* Dietary Filter Pills */}
          <div className="flex gap-2 mt-3 text-[10px] font-bold">
            {(["All", "Veg", "Non Veg"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1 rounded-full border transition-all ${
                  filterType === t
                    ? "bg-orange-500 text-white border-orange-500 shadow-md"
                    : "bg-gray-800 text-gray-400 border-gray-700"
                }`}
              >
                {t === "Veg" ? "🟢 Veg" : t === "Non Veg" ? "🔴 Non-Veg" : "All"}
              </button>
            ))}
          </div>
        </div>

        {/* Category Horizontal Scroll Bar */}
        <div className="bg-gray-950 px-3 py-2 border-b border-gray-800/60 overflow-x-auto flex gap-2 no-scrollbar shrink-0">
          <button
            onClick={() => setSelectedCatId(null)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedCatId === null ? "bg-[#2ec4b6] text-black" : "bg-gray-900 text-gray-400"
            }`}
          >
            All Items
          </button>
          {activeCategories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCatId(c.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedCatId === c.id ? "bg-[#2ec4b6] text-black" : "bg-gray-900 text-gray-400"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Mobile Menu List Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-black no-scrollbar">
          
          {/* Combos Banner if present */}
          {combos.length > 0 && !selectedCatId && (
            <div className="mb-4">
              <span className="text-[10px] font-extrabold text-orange-400 uppercase tracking-wider block mb-2">🔥 Special Combo Packages</span>
              <div className="space-y-2">
                {combos.map((combo) => (
                  <div key={combo.id} className="bg-gradient-to-r from-gray-900 to-black p-3 rounded-2xl border border-orange-500/30 flex items-center justify-between shadow-lg">
                    <div>
                      <span className="text-[9px] bg-orange-500 text-white px-2 py-0.5 rounded-full font-bold">SAVE BIG</span>
                      <h5 className="text-xs font-extrabold text-white mt-1">{combo.name}</h5>
                      <p className="text-[10px] text-gray-400">{combo.description}</p>
                      <p className="text-xs font-black text-orange-400 mt-1">₹{combo.price}</p>
                    </div>
                    {combo.image && (
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-gray-800 bg-gray-900 relative">
                        <DishMedia src={combo.image} alt={combo.name} className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dishes List */}
          <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider block mb-1">
            {selectedCatId ? categories.find((c) => c.id === selectedCatId)?.name : "Full Menu"} ({filteredDishes.length})
          </span>

          {filteredDishes.length > 0 ? (
            filteredDishes.map((dish) => (
              <div
                key={dish.id}
                className="bg-gray-900/80 border border-gray-800/80 rounded-2xl p-3 flex gap-3 items-center shadow-md relative"
              >
                {/* Dish Media (Video or Photo) */}
                <div className="w-16 h-16 rounded-xl bg-gray-800 overflow-hidden shrink-0 relative border border-gray-700/60 shadow-inner">
                  <DishMedia src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                  <span className="absolute top-1 left-1 text-xs">
                    {dish.dish_type === "Veg" ? "🟢" : "🔴"}
                  </span>
                </div>

                {/* Dish Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1 mb-0.5">
                    {dish.chef_special && (
                      <span className="text-[9px] bg-purple-950 text-purple-300 border border-purple-800 px-1.5 rounded font-bold">Chef Special</span>
                    )}
                    {dish.best_seller && (
                      <span className="text-[9px] bg-amber-950 text-amber-300 border border-amber-800 px-1.5 rounded font-bold">Best Seller</span>
                    )}
                  </div>

                  <h5 className="text-xs font-bold text-white truncate">{dish.name}</h5>
                  <p className="text-[10px] text-gray-400 line-clamp-1">{dish.short_description || dish.full_description}</p>
                  
                  <div className="flex items-center justify-between mt-1.5">
                    <div className="flex items-baseline gap-1">
                      <span className="text-xs font-black text-white">₹{dish.price}</span>
                      {dish.discount_price && (
                        <span className="text-[10px] text-gray-500 line-through">₹{dish.discount_price}</span>
                      )}
                    </div>

                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                      dish.availability === "Available" ? "bg-green-950 text-green-400 border border-green-800" : "bg-red-950 text-red-400 border border-red-800"
                    }`}>
                      {dish.availability}
                    </span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-gray-500 text-center py-10">No items available in this section.</p>
          )}
        </div>

        {/* Bottom Phone Bar */}
        <div className="bg-gray-950 p-2 text-center border-t border-gray-800 shrink-0">
          <span className="text-[10px] text-gray-500">Powered by ServIQ Digital Menu</span>
        </div>
      </div>
    </div>
  );
}
