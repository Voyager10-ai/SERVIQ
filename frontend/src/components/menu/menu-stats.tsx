"use client";

import { Category, Dish, Combo } from "@/types";
import { UtensilsCrossed, Layers, Sparkles, Award, Flame, CheckCircle2, EyeOff, Package } from "lucide-react";
import { useTheme } from "@/context/theme-context";

interface MenuStatsProps {
  categories: Category[];
  dishes: Dish[];
  combos?: Combo[];
}

export function MenuStats({ categories, dishes, combos = [] }: MenuStatsProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const totalCategories = categories.length;
  const totalDishes = dishes.length;
  const availableDishesCount = dishes.filter((d) => d.availability === "Available").length;
  const hiddenDishesCount = dishes.filter((d) => d.status === "Hidden" || d.availability === "Out of Stock" || d.availability === "Unavailable").length;
  const chefSpecialsCount = dishes.filter((d) => d.chef_special).length;
  const bestSellersCount = dishes.filter((d) => d.best_seller).length;
  const trendingCount = dishes.filter((d) => d.trending).length;
  const totalCombos = combos.length;

  return (
    <div className={`border rounded-[2rem] p-5 shadow-sm transition-colors duration-300 ${
      isDark ? "bg-[#141414] border-gray-800 text-white" : "bg-[#fef3c7] border-amber-200/80 text-gray-900"
    }`}>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className={`text-xl font-black ${isDark ? "text-white" : "text-[#78350f]"}`}>Menu Overview & Metrics</h2>
          <p className={`text-xs font-bold ${isDark ? "text-gray-400" : "text-[#92400e]"}`}>
            Live overview of categories, dishes, availability, tags & combos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {/* 1. Total Categories */}
        <div className={`rounded-xl p-3 border shadow-sm transition-colors ${
          isDark ? "bg-black/50 border-gray-800" : "bg-white/80 border-amber-200/60"
        }`}>
          <p className="text-[10px] font-bold text-gray-500 mb-1 flex items-center gap-1">
            <Layers size={12} className="text-amber-500" /> Total Categories
          </p>
          <p className="text-2xl font-black">{totalCategories}</p>
        </div>

        {/* 2. Total Dishes */}
        <div className={`rounded-xl p-3 border shadow-sm transition-colors ${
          isDark ? "bg-black/50 border-gray-800" : "bg-white/80 border-amber-200/60"
        }`}>
          <p className="text-[10px] font-bold text-gray-500 mb-1 flex items-center gap-1">
            <UtensilsCrossed size={12} className="text-orange-500" /> Total Dishes
          </p>
          <p className="text-2xl font-black">{totalDishes}</p>
        </div>

        {/* 3. Available Dishes */}
        <div className={`rounded-xl p-3 border shadow-sm transition-colors ${
          isDark ? "bg-emerald-950/20 border-emerald-800/40 text-emerald-400" : "bg-emerald-100/90 border-emerald-200 text-emerald-900"
        }`}>
          <p className="text-[10px] font-bold mb-1 flex items-center gap-1">
            <CheckCircle2 size={12} /> Available
          </p>
          <p className="text-2xl font-black">{availableDishesCount}</p>
        </div>

        {/* 4. Hidden Dishes */}
        <div className={`rounded-xl p-3 border shadow-sm transition-colors ${
          isDark ? "bg-gray-900/40 border-gray-800 text-gray-400" : "bg-gray-200/80 border-gray-300 text-gray-800"
        }`}>
          <p className="text-[10px] font-bold mb-1 flex items-center gap-1">
            <EyeOff size={12} /> Hidden
          </p>
          <p className="text-2xl font-black">{hiddenDishesCount}</p>
        </div>

        {/* 5. Chef Specials */}
        <div className={`rounded-xl p-3 border shadow-sm transition-colors ${
          isDark ? "bg-purple-950/20 border-purple-800/40 text-purple-400" : "bg-purple-100/90 border-purple-200 text-purple-900"
        }`}>
          <p className="text-[10px] font-bold mb-1 flex items-center gap-1">
            <Sparkles size={12} /> Chef Specials
          </p>
          <p className="text-2xl font-black">{chefSpecialsCount}</p>
        </div>

        {/* 6. Best Sellers */}
        <div className={`rounded-xl p-3 border shadow-sm transition-colors ${
          isDark ? "bg-amber-950/20 border-amber-800/40 text-amber-400" : "bg-amber-100/90 border-amber-200 text-amber-900"
        }`}>
          <p className="text-[10px] font-bold mb-1 flex items-center gap-1">
            <Award size={12} /> Best Sellers
          </p>
          <p className="text-2xl font-black">{bestSellersCount}</p>
        </div>

        {/* 7. Trending Dishes */}
        <div className={`rounded-xl p-3 border shadow-sm transition-colors ${
          isDark ? "bg-red-950/20 border-red-800/40 text-red-400" : "bg-red-100/90 border-red-200 text-red-900"
        }`}>
          <p className="text-[10px] font-bold mb-1 flex items-center gap-1">
            <Flame size={12} /> Trending
          </p>
          <p className="text-2xl font-black">{trendingCount}</p>
        </div>

        {/* 8. Combos */}
        <div className={`rounded-xl p-3 border shadow-sm transition-colors ${
          isDark ? "bg-blue-950/20 border-blue-800/40 text-blue-400" : "bg-blue-100/90 border-blue-200 text-blue-900"
        }`}>
          <p className="text-[10px] font-bold mb-1 flex items-center gap-1">
            <Package size={12} /> Combos
          </p>
          <p className="text-2xl font-black">{totalCombos}</p>
        </div>
      </div>
    </div>
  );
}

