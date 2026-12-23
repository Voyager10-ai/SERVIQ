"use client";

import { useEffect, useState, use } from "react";
import {
  ArrowLeft,
  Search,
  Loader2,
  AlertCircle,
  UtensilsCrossed,
  ChevronRight,
  Heart,
  Bot,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Star,
  ArrowUp,
  ArrowDown,
  Clock,
  X
} from "lucide-react";
import api from "@/lib/api";
import { Dish } from "@/types";
import { CustomerDishModal } from "@/components/qr-menu/customer-dish-modal";
import { AIAssistantModal } from "@/components/qr-menu/ai-assistant-modal";
import { DishMedia } from "@/components/menu/dish-media";
import { useFavorites } from "@/hooks/use-favorites";
import { DishCardSkeleton } from "@/components/qr-menu/skeleton-loaders";

interface CategoryData {
  id: string;
  name: string;
  description: string | null;
  image: string | null;
}

type SortOption = "recommended" | "popular" | "top_rated" | "price_low" | "price_high" | "newest";

export default function CategoryPage({ params }: { params: Promise<{ token: string; categoryId: string }> }) {
  const resolvedParams = use(params);
  const { token, categoryId } = resolvedParams;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState<CategoryData | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [allDishes, setAllDishes] = useState<Dish[]>([]);
  const [restaurantName, setRestaurantName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [currency, setCurrency] = useState("₹");

  const [search, setSearch] = useState("");
  const [dietaryFilter, setDietaryFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [showSortMenu, setShowSortMenu] = useState(false);

  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);

  const { toggleFavorite, isFavorite } = useFavorites();

  useEffect(() => {
    loadCategory();
  }, [token, categoryId]);

  const loadCategory = async () => {
    setLoading(true);
    setError("");
    try {
      // Validate token first
      const valRes = await api.get(`/public/menu/validate/${token}`);
      setRestaurantName(valRes.data.restaurant_name);
      setTableNumber(valRes.data.table_number);
      setCurrency(valRes.data.currency || "₹");

      // Load category dishes
      const catRes = await api.get(`/public/menu/${token}/categories/${categoryId}`);
      setCategory(catRes.data.category);
      setDishes(catRes.data.dishes || []);

      // Load all dishes for the modal pairings
      const menuRes = await api.get(`/public/menu/${token}`);
      setAllDishes(menuRes.data.dishes || []);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Category not found or unavailable.");
    } finally {
      setLoading(false);
    }
  };

  const filteredDishes = dishes.filter((d) => {
    if (dietaryFilter && d.dish_type !== dietaryFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!d.name.toLowerCase().includes(q) && !(d.short_description || "").toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const SORT_OPTIONS: { value: SortOption; label: string; icon: React.ReactNode }[] = [
    { value: "recommended", label: "Recommended", icon: <Sparkles size={12} /> },
    { value: "popular", label: "Popular", icon: <TrendingUp size={12} /> },
    { value: "top_rated", label: "Top Rated", icon: <Star size={12} /> },
    { value: "price_low", label: "Price: Low → High", icon: <ArrowUp size={12} /> },
    { value: "price_high", label: "Price: High → Low", icon: <ArrowDown size={12} /> },
    { value: "newest", label: "Newest First", icon: <Clock size={12} /> },
  ];

  const renderSpiceIndicator = (spice: string) => {
    switch (spice) {
      case "Mild": return <span className="text-[10px] font-bold text-green-400">🟢 Mild</span>;
      case "Medium": return <span className="text-[10px] font-bold text-yellow-400">🟡 Medium</span>;
      case "Hot": return <span className="text-[10px] font-bold text-orange-400">🟠 Hot</span>;
      case "Very Hot": return <span className="text-[10px] font-bold text-red-400 animate-pulse">🔴 Fiery</span>;
      default: return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-white p-4 max-w-md mx-auto space-y-4 pt-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 bg-gray-800 rounded-xl animate-pulse" />
          <div className="h-5 bg-gray-800 rounded-full w-40 animate-pulse" />
        </div>
        <DishCardSkeleton count={4} />
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle size={40} className="text-red-400 mb-4" />
        <h2 className="text-xl font-black mb-2">Category Not Found</h2>
        <p className="text-xs text-gray-400 mb-4">{error}</p>
        <a href={`/menu/${token}`} className="px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-2xl font-extrabold text-xs">
          ← Back to Menu
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans pb-6">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#101012]/95 backdrop-blur-md border-b border-gray-800/80 px-4 py-3 shadow-xl">
        <div className="flex items-center gap-3">
          <a href={`/menu/${token}`} className="p-1.5 bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 transition-colors">
            <ArrowLeft size={18} />
          </a>
          <div>
            <h1 className="font-black text-sm">{category.name}</h1>
            <p className="text-[10px] text-gray-400">{filteredDishes.length} dishes • {restaurantName}</p>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-3 text-gray-400" />
          <input
            type="text"
            placeholder={`Search in ${category.name}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#121214] border border-gray-800 rounded-2xl py-2.5 pl-10 pr-4 text-xs text-white placeholder:text-gray-500 outline-none focus:border-orange-500"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-2.5 text-gray-500 hover:text-white">
              <X size={16} />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar text-xs font-bold">
          {[
            { id: "", label: "All" },
            { id: "Veg", label: "🟢 Veg" },
            { id: "Non Veg", label: "🔴 Non Veg" },
            { id: "Vegan", label: "🌱 Vegan" },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setDietaryFilter(f.id)}
              className={`px-3 py-1.5 rounded-full border whitespace-nowrap transition-all ${
                dietaryFilter === f.id
                  ? "bg-orange-500 text-white border-orange-500"
                  : "bg-[#121214] text-gray-400 border-gray-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Dishes */}
        {filteredDishes.length > 0 ? (
          <div className="space-y-3">
            {filteredDishes.map((dish) => (
              <div
                key={dish.id}
                onClick={() => { setSelectedDish(dish); setIsDishModalOpen(true); }}
                className="bg-[#121214] border border-gray-800/90 hover:border-orange-500/40 rounded-3xl p-3.5 flex gap-3.5 items-center shadow-lg cursor-pointer transition-all"
              >
                <div className="w-20 h-20 rounded-2xl bg-black border border-gray-800 overflow-hidden shrink-0 relative">
                  <DishMedia src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                  <span className="absolute top-1.5 left-1.5 text-xs bg-black/70 backdrop-blur-md px-1.5 py-0.5 rounded-full">
                    {dish.dish_type === "Veg" ? "🟢" : "🔴"}
                  </span>
                  <button onClick={(e) => { e.stopPropagation(); toggleFavorite(dish.id); }} className="absolute top-1.5 right-1.5">
                    <Heart size={12} className={isFavorite(dish.id) ? "text-red-500 fill-red-500" : "text-white/40"} />
                  </button>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                    {dish.chef_special && <span className="text-[9px] bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded-full font-bold">Special</span>}
                    {dish.best_seller && <span className="text-[9px] bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded-full font-bold">Best Seller</span>}
                    {renderSpiceIndicator(dish.spice_level)}
                  </div>
                  <h4 className="font-extrabold text-sm text-white truncate">{dish.name}</h4>
                  <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5">{dish.short_description || "Prepared fresh."}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-base font-black text-white">{currency}{dish.price}</span>
                    <span className="text-[10px] font-bold text-orange-400 flex items-center gap-0.5">
                      Details <ChevronRight size={12} />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-[#121214] border border-gray-800 rounded-3xl p-8 text-center space-y-2">
            <UtensilsCrossed size={32} className="text-gray-600 mx-auto" />
            <p className="text-xs font-bold text-gray-400">No dishes available in this category.</p>
          </div>
        )}
      </main>

      {/* Modals */}
      <CustomerDishModal
        dish={selectedDish}
        isOpen={isDishModalOpen}
        onClose={() => setIsDishModalOpen(false)}
        allDishes={allDishes}
        onSelectDish={(d) => { setSelectedDish(d); setIsDishModalOpen(true); }}
        onAskAIAboutDish={(qText) => { setIsDishModalOpen(false); setIsAIModalOpen(true); }}
        currency={currency}
      />
      <AIAssistantModal
        token={token}
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        guestCount={2}
        restaurantName={restaurantName}
        tableNumber={tableNumber}
        onSelectDish={(d) => { setIsAIModalOpen(false); setSelectedDish(d); setIsDishModalOpen(true); }}
      />
    </div>
  );
}
