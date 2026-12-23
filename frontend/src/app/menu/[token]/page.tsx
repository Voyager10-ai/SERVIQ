"use client";

import { useEffect, useState, use } from "react";
import {
  Search,
  Bot,
  Sparkles,
  Award,
  Flame,
  Users,
  Clock,
  AlertCircle,
  Loader2,
  UtensilsCrossed,
  Camera,
  ChevronRight,
  CheckCircle2,
  Heart,
  Home,
  BookOpen,
  MessageCircle,
  MoreHorizontal,
  SlidersHorizontal,
  TrendingUp,
  Star,
  ArrowDown,
  ArrowUp,
  X,
  MapPin,
  Phone
} from "lucide-react";
import api from "@/lib/api";
import { Category, Dish, Combo } from "@/types";
import { CustomerDishModal } from "@/components/qr-menu/customer-dish-modal";
import { AIAssistantModal } from "@/components/qr-menu/ai-assistant-modal";
import { DishMedia } from "@/components/menu/dish-media";
import { DiningModesModal } from "@/components/qr-menu/dining-modes-modal";
import { useFavorites } from "@/hooks/use-favorites";
import { CategorySkeleton, DishCardSkeleton, WelcomeSkeleton } from "@/components/qr-menu/skeleton-loaders";

interface ValidationData {
  valid: boolean;
  is_closed?: boolean;
  operating_status?: string;
  table_id: string;
  table_number: string;
  capacity: number;
  floor_name: string;
  restaurant_id: string;
  restaurant_name: string;
  restaurant_type: string;
  logo_url: string | null;
  currency: string;
  opening_time: string;
  closing_time: string;
  address: string;
  detected_guests_placeholder: number;
}

type SortOption = "recommended" | "popular" | "top_rated" | "price_low" | "price_high" | "newest";
type BottomTab = "home" | "menu" | "search" | "ai" | "more";

export default function CustomerQRMenuPage({ params }: { params: Promise<{ token: string }> }) {
  const resolvedParams = use(params);
  const token = resolvedParams.token;

  // Validation & Meta States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [meta, setMeta] = useState<ValidationData | null>(null);

  // Offline detection state
  const [isOffline, setIsOffline] = useState(false);

  // Menu Data States
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [combos, setCombos] = useState<Combo[]>([]);

  // Guest Count State
  const [guestCount, setGuestCount] = useState<number>(2);

  // Active View / Filter States
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dietaryFilter, setDietaryFilter] = useState<string>("");
  const [specialFilter, setSpecialFilter] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [showSortMenu, setShowSortMenu] = useState(false);

  // Bottom Navigation
  const [activeTab, setActiveTab] = useState<BottomTab>("home");
  const [showSearchView, setShowSearchView] = useState(false);

  // Modals
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [isDiningModesOpen, setIsDiningModesOpen] = useState(false);
  const [aiInitialQuery, setAiInitialQuery] = useState<string>("");
  const [showWaiterDecidedPrompt, setShowWaiterDecidedPrompt] = useState(false);

  // Favorites
  const { toggleFavorite, isFavorite } = useFavorites();

  // Live Date & Time
  const [currentTime, setCurrentTime] = useState("");

  useEffect(() => {
    updateTime();
    const timer = setInterval(updateTime, 1000);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      clearInterval(timer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const updateTime = () => {
    const now = new Date();
    setCurrentTime(
      now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) +
        " • " +
        now.toLocaleDateString([], { month: "short", day: "numeric" })
    );
  };

  useEffect(() => {
    if (token) {
      loadData();
    }
  }, [token]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      // 1. Validate QR Token
      const valRes = await api.get<ValidationData>(`/public/menu/validate/${token}`);
      setMeta(valRes.data);
      setGuestCount(valRes.data.detected_guests_placeholder || valRes.data.capacity || 2);

      // 2. Load Public Menu Data (even if closed, for cache)
      if (!valRes.data.is_closed) {
        const menuRes = await api.get(`/public/menu/${token}`);
        setCategories(menuRes.data.categories || []);
        setDishes(menuRes.data.dishes || []);
        setCombos(menuRes.data.combos || []);
      }

      // 3. Log analytics event
      try {
        await api.post(`/public/menu/${token}/analytics`, {
          event_type: "QR_SCANNED",
          device_type: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop"
        });
      } catch {
        // Analytics logging is non-critical
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Invalid or inactive QR code.");
    } finally {
      setLoading(false);
    }
  };

  // Sorting logic
  const sortDishes = (dishList: Dish[]): Dish[] => {
    const sorted = [...dishList];
    switch (sortBy) {
      case "popular":
        return sorted.sort((a, b) => (b.best_seller ? 1 : 0) - (a.best_seller ? 1 : 0) || (b.trending ? 1 : 0) - (a.trending ? 1 : 0));
      case "top_rated":
        return sorted.sort((a, b) => (b.chef_special ? 1 : 0) - (a.chef_special ? 1 : 0) || (b.best_seller ? 1 : 0) - (a.best_seller ? 1 : 0));
      case "price_low":
        return sorted.sort((a, b) => a.price - b.price);
      case "price_high":
        return sorted.sort((a, b) => b.price - a.price);
      case "newest":
        return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      default:
        return sorted.sort((a, b) => (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0) || (b.best_seller ? 1 : 0) - (a.best_seller ? 1 : 0) || a.display_priority - b.display_priority);
    }
  };

  // Filtered Dishes List
  const filteredDishes = sortDishes(dishes.filter((d) => {
    if (selectedCatId && d.category_id !== selectedCatId) return false;
    if (dietaryFilter && d.dish_type !== dietaryFilter) return false;
    if (specialFilter === "chef_special" && !d.chef_special) return false;
    if (specialFilter === "best_seller" && !d.best_seller) return false;
    if (specialFilter === "trending" && !d.trending) return false;
    if (search) {
      const q = search.toLowerCase();
      const nameMatch = d.name.toLowerCase().includes(q);
      const descMatch = (d.short_description || "").toLowerCase().includes(q);
      const ingMatch = d.ingredients?.some((ing) => ing.ingredient_name.toLowerCase().includes(q));
      if (!nameMatch && !descMatch && !ingMatch) return false;
    }
    return true;
  }));

  // Specials and Best Sellers
  const specials = dishes.filter((d) => d.chef_special);
  const bestSellers = dishes.filter((d) => d.best_seller);
  const recommended = dishes.filter((d) => d.recommended || d.trending);

  // Open dish modal helper
  const handleOpenDish = (dish: Dish) => {
    setSelectedDish(dish);
    setIsDishModalOpen(true);
  };

  // Handle bottom tab navigation
  const handleTabChange = (tab: BottomTab) => {
    setActiveTab(tab);
    if (tab === "home") {
      setSelectedCatId(null);
      setSearch("");
      setShowSearchView(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (tab === "menu") {
      setShowSearchView(false);
      const el = document.getElementById("menu-section");
      el?.scrollIntoView({ behavior: "smooth" });
    } else if (tab === "search") {
      setShowSearchView(true);
      setTimeout(() => document.getElementById("search-input")?.focus(), 100);
    } else if (tab === "ai") {
      setAiInitialQuery("");
      setIsAIModalOpen(true);
    } else if (tab === "more") {
      // Scroll to bottom for info
      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    }
  };

  // Visual Spice Badge Indicator
  const renderSpiceIndicator = (spice: string) => {
    switch (spice) {
      case "Mild":
        return <span className="text-[10px] font-bold text-green-400">🟢 Mild</span>;
      case "Medium":
        return <span className="text-[10px] font-bold text-yellow-400">🟡 Medium</span>;
      case "Hot":
        return <span className="text-[10px] font-bold text-orange-400">🟠 Hot</span>;
      case "Very Hot":
        return <span className="text-[10px] font-bold text-red-400 animate-pulse">🔴 Fiery</span>;
      default:
        return null;
    }
  };

  const SORT_OPTIONS: { value: SortOption; label: string; icon: React.ReactNode }[] = [
    { value: "recommended", label: "Recommended", icon: <Sparkles size={12} /> },
    { value: "popular", label: "Popular", icon: <TrendingUp size={12} /> },
    { value: "top_rated", label: "Top Rated", icon: <Star size={12} /> },
    { value: "price_low", label: "Price: Low → High", icon: <ArrowUp size={12} /> },
    { value: "price_high", label: "Price: High → Low", icon: <ArrowDown size={12} /> },
    { value: "newest", label: "Newest First", icon: <Clock size={12} /> },
  ];

  // 1. Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
          <Loader2 size={32} className="animate-spin text-white" />
        </div>
        <p className="text-sm font-bold text-gray-400 animate-pulse">Validating QR Code & Loading Menu...</p>
      </div>
    );
  }

  // 2. Error / QR Invalid State
  if (error || !meta) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-4 shadow-xl">
          <AlertCircle size={40} />
        </div>
        <span className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/30 px-3 py-1 rounded-full font-bold uppercase tracking-wider mb-2">
          QR Code Invalid or Inactive
        </span>
        <h2 className="text-2xl font-black mb-2">Table QR Not Found</h2>
        <p className="text-xs text-gray-400 max-w-sm mb-6 leading-relaxed">
          {error || "This table QR code is invalid, inactive, or has been disabled. Please contact the restaurant staff for assistance."}
        </p>
        <button
          onClick={loadData}
          className="px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-2xl font-extrabold text-xs shadow-lg transition-transform hover:scale-105"
        >
          Try Scanning Again
        </button>
      </div>
    );
  }

  // 3. Restaurant Closed State
  if (meta.is_closed) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-3xl font-black text-white mb-4 shadow-xl shadow-orange-500/20">
          {meta.restaurant_name.charAt(0)}
        </div>
        <h2 className="text-2xl font-black mb-1">{meta.restaurant_name}</h2>
        <span className="text-[10px] bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-full font-bold uppercase tracking-wider mb-4">
          Currently Closed
        </span>
        <p className="text-sm text-gray-400 max-w-xs mb-6 leading-relaxed">
          We're currently closed. Please visit us during our opening hours.
        </p>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-2 max-w-xs w-full">
          <h4 className="text-xs font-black text-gray-400 uppercase tracking-wider">Opening Hours</h4>
          <p className="text-lg font-black text-orange-400 flex items-center justify-center gap-2">
            <Clock size={18} /> {meta.opening_time} — {meta.closing_time}
          </p>
          {meta.address && (
            <p className="text-[11px] text-gray-500 flex items-center justify-center gap-1 pt-1">
              <MapPin size={10} /> {meta.address}
            </p>
          )}
        </div>
        <p className="text-[10px] text-gray-600 mt-8">Powered by ServIQ</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans pb-20 selection:bg-orange-500 selection:text-white">
      
      {/* Top Mobile Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#101012]/95 backdrop-blur-md border-b border-gray-800/80 px-4 py-3 shadow-xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center font-black text-white text-lg shadow-md shadow-orange-500/20 shrink-0">
            {meta.restaurant_name.charAt(0)}
          </div>
          <div>
            <h1 className="font-black text-sm tracking-tight truncate max-w-[180px] sm:max-w-xs">{meta.restaurant_name}</h1>
            <p className="text-[10px] font-bold text-orange-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> {meta.floor_name} • Table {meta.table_number}
            </p>
          </div>
        </div>

        {/* Live Date/Time Badge */}
        <div className="text-right">
          <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
            <Clock size={10} /> {currentTime}
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-md mx-auto px-4 pt-4 space-y-5">
        
        {/* Welcome Banner Card */}
        <div className="bg-gradient-to-br from-gray-900 via-[#141414] to-black border border-gray-800 rounded-3xl p-5 shadow-2xl relative overflow-hidden">
          <div className="relative z-10 space-y-3">
            <div>
              <span className="text-[9px] bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                Digital Dining Experience
              </span>
              <h2 className="text-xl font-black text-white mt-1.5">Welcome to {meta.restaurant_name}</h2>
              <p className="text-xs text-gray-400 mt-1">
                Explore our full menu, ingredients, spice levels, and ask our AI assistant for recommendations!
              </p>
            </div>

            {/* Guest Count Selector (Camera AI Placeholder Integration) */}
            <div className="bg-black/60 border border-gray-800 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                  <Camera size={12} className="text-orange-400" /> Guest Count
                </span>
                <p className="text-xs font-bold text-white mt-0.5">
                  Tailors recommendations for {guestCount} {guestCount === 1 ? "guest" : "guests"}
                </p>
              </div>

              {/* Guest Count Increment/Decrement */}
              <div className="flex items-center gap-1.5 bg-gray-900 border border-gray-800 p-1 rounded-xl">
                {[1, 2, 3, 4, 5, 6].map((num) => (
                  <button
                    key={num}
                    onClick={() => setGuestCount(num)}
                    className={`px-2 py-1 rounded-lg text-xs font-extrabold transition-all ${
                      guestCount === num
                        ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md scale-105"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    {num === 6 ? "6+" : num}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => {
                  setAiInitialQuery("");
                  setIsAIModalOpen(true);
                }}
                className="py-2.5 px-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 shadow-lg shadow-orange-500/20 transition-transform active:scale-95"
              >
                <Bot size={14} /> Ask AI
              </button>
              <button
                onClick={() => setIsDiningModesOpen(true)}
                className="py-2.5 px-2 bg-amber-950/80 hover:bg-amber-900 text-amber-200 border border-amber-800/60 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 transition-colors"
              >
                🎯 Dining Modes
              </button>
              <button
                onClick={() => {
                  setSpecialFilter("chef_special");
                  const el = document.getElementById("menu-section");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
                className="py-2.5 px-2 bg-purple-950/80 hover:bg-purple-900 text-purple-200 border border-purple-800/60 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 transition-colors"
              >
                <Sparkles size={14} /> Specials
              </button>
            </div>
          </div>
        </div>

        {/* Offline Connection Lost Banner */}
        {isOffline && (
          <div className="bg-yellow-950/90 border border-yellow-500/50 text-yellow-200 p-3 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg animate-pulse">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-yellow-400 shrink-0" />
              <span>Connection Lost — Previously loaded menu remains available.</span>
            </div>
            <button onClick={loadData} className="underline text-[11px] hover:text-white shrink-0">
              Retry
            </button>
          </div>
        )}

        {/* Today's Specials Section */}
        {specials.length > 0 && !selectedCatId && !search && (
          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase text-purple-400 tracking-wider px-1 flex items-center gap-1.5">
              <Sparkles size={14} /> Today's Specials
            </h3>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {specials.slice(0, 6).map((dish) => (
                <div
                  key={dish.id}
                  onClick={() => handleOpenDish(dish)}
                  className="min-w-[140px] bg-gradient-to-b from-purple-950/40 to-[#121214] border border-purple-800/40 rounded-2xl p-3 cursor-pointer hover:border-purple-500/60 transition-all hover:scale-[1.02] shrink-0"
                >
                  <div className="w-full h-24 rounded-xl bg-black border border-gray-800 overflow-hidden mb-2 relative">
                    <DishMedia src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                    <span className="absolute top-1 left-1 text-[9px] bg-black/70 backdrop-blur-md px-1.5 py-0.5 rounded-full">
                      {dish.dish_type === "Veg" ? "🟢" : "🔴"}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(dish.id); }}
                      className="absolute top-1 right-1"
                    >
                      <Heart size={14} className={isFavorite(dish.id) ? "text-red-500 fill-red-500" : "text-white/60"} />
                    </button>
                  </div>
                  <h4 className="text-xs font-bold text-white truncate">{dish.name}</h4>
                  <p className="text-xs font-black text-purple-400 mt-0.5">{meta.currency}{dish.price}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Best Sellers Section */}
        {bestSellers.length > 0 && !selectedCatId && !search && (
          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase text-amber-400 tracking-wider px-1 flex items-center gap-1.5">
              <Award size={14} /> Most Loved
            </h3>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {bestSellers.slice(0, 6).map((dish, idx) => (
                <div
                  key={dish.id}
                  onClick={() => handleOpenDish(dish)}
                  className="min-w-[140px] bg-gradient-to-b from-amber-950/40 to-[#121214] border border-amber-800/40 rounded-2xl p-3 cursor-pointer hover:border-amber-500/60 transition-all hover:scale-[1.02] shrink-0"
                >
                  <div className="w-full h-24 rounded-xl bg-black border border-gray-800 overflow-hidden mb-2 relative">
                    <DishMedia src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                    <span className="absolute top-1 left-1 text-[9px] bg-amber-500 text-white font-black px-1.5 py-0.5 rounded-full">
                      #{idx + 1}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(dish.id); }}
                      className="absolute top-1 right-1"
                    >
                      <Heart size={14} className={isFavorite(dish.id) ? "text-red-500 fill-red-500" : "text-white/60"} />
                    </button>
                  </div>
                  <h4 className="text-xs font-bold text-white truncate">{dish.name}</h4>
                  <p className="text-xs font-black text-amber-400 mt-0.5">{meta.currency}{dish.price}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Search & Dietary Filters */}
        <div className="space-y-2.5">
          {/* Mobile Search Bar */}
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-3 text-gray-400" />
            <input
              id="search-input"
              type="text"
              placeholder="Search dish, ingredients (e.g. Paneer, Garlic)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#121214] border border-gray-800 rounded-2xl py-2.5 pl-10 pr-4 text-xs text-white placeholder:text-gray-500 outline-none focus:border-orange-500 transition-colors shadow-inner"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-2.5 text-gray-500 hover:text-white">
                <X size={16} />
              </button>
            )}
          </div>

          {/* Dietary Filter Pills */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar text-xs font-bold py-1">
            {[
              { id: "", label: "All Items" },
              { id: "Veg", label: "🟢 Veg" },
              { id: "Non Veg", label: "🔴 Non Veg" },
              { id: "Vegan", label: "🌱 Vegan" },
              { id: "Jain", label: "🥬 Jain" },
              { id: "Egg", label: "🥚 Egg" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setDietaryFilter(f.id)}
                className={`px-3 py-1.5 rounded-full border whitespace-nowrap transition-all ${
                  dietaryFilter === f.id
                    ? "bg-orange-500 text-white border-orange-500 shadow-md scale-105"
                    : "bg-[#121214] text-gray-400 border-gray-800 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Categories Carousel / Cards */}
        {categories.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase text-gray-400 tracking-wider px-1">Menu Categories</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {categories.map((cat) => {
                const isSelected = selectedCatId === cat.id;
                return (
                  <div
                    key={cat.id}
                    onClick={() => setSelectedCatId(isSelected ? null : cat.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between shadow-md ${
                      isSelected
                        ? "bg-gradient-to-br from-orange-500/20 to-amber-500/20 border-orange-500 ring-2 ring-orange-500/30"
                        : "bg-[#121214] border-gray-800 hover:border-gray-700"
                    }`}
                  >
                    <div>
                      <h4 className="font-extrabold text-xs text-white truncate">{cat.name}</h4>
                      <p className="text-[10px] text-gray-400 mt-0.5">{cat.dish_count || 0} Dishes</p>
                    </div>
                    <span className={`text-[9px] font-extrabold mt-2 self-start px-2 py-0.5 rounded-full ${
                      isSelected ? "bg-orange-500 text-white" : "bg-black/60 text-gray-400"
                    }`}>
                      {isSelected ? "Selected" : "Browse"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Combos Banner Section */}
        {combos.length > 0 && !selectedCatId && !search && (
          <div className="space-y-2 pt-1">
            <h3 className="text-xs font-black uppercase text-orange-400 tracking-wider px-1 flex items-center gap-1.5">
              <Flame size={14} /> Group Meal Bundles & Combos
            </h3>
            <div className="space-y-3">
              {combos.map((combo) => (
                <div
                  key={combo.id}
                  className="bg-gradient-to-r from-gray-900 via-[#141414] to-black p-4 rounded-3xl border border-orange-500/30 shadow-xl flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <span className="text-[9px] bg-orange-500 text-white font-extrabold px-2 py-0.5 rounded-full">
                      GROUP COMBO
                    </span>
                    <h4 className="text-sm font-black text-white">{combo.name}</h4>
                    <p className="text-[11px] text-gray-400 line-clamp-1">{combo.description}</p>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {combo.items.map((item) => (
                        <span key={item.id} className="text-[10px] bg-black/60 text-gray-300 px-2 py-0.5 rounded-md border border-gray-800 flex items-center gap-1">
                          <CheckCircle2 size={10} className="text-emerald-400" /> {item.dish_name || "Dish"} × {item.quantity}
                        </span>
                      ))}
                    </div>

                    <p className="text-base font-black text-orange-400 pt-1">{meta.currency}{combo.price}</p>
                  </div>

                  {combo.image && (
                    <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 border border-gray-800 bg-black">
                      <DishMedia src={combo.image} alt={combo.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dishes List Section */}
        <div id="menu-section" className="space-y-3 pt-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-black uppercase text-gray-400 tracking-wider">
              {selectedCatId ? categories.find((c) => c.id === selectedCatId)?.name : "All Menu Items"} ({filteredDishes.length})
            </h3>
            <div className="flex items-center gap-2">
              {selectedCatId && (
                <button onClick={() => setSelectedCatId(null)} className="text-[10px] text-orange-400 font-bold hover:underline">
                  Clear
                </button>
              )}
              {/* Sort Button */}
              <div className="relative">
                <button
                  onClick={() => setShowSortMenu(!showSortMenu)}
                  className="text-[10px] font-bold text-gray-400 hover:text-white flex items-center gap-1 bg-gray-900 border border-gray-800 px-2.5 py-1 rounded-lg"
                >
                  <SlidersHorizontal size={10} /> Sort
                </button>
                {showSortMenu && (
                  <div className="absolute right-0 top-8 z-30 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl min-w-[160px] overflow-hidden">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => { setSortBy(opt.value); setShowSortMenu(false); }}
                        className={`w-full px-3 py-2 text-left text-[11px] font-bold flex items-center gap-2 transition-colors ${
                          sortBy === opt.value ? "text-orange-400 bg-orange-500/10" : "text-gray-300 hover:bg-gray-800"
                        }`}
                      >
                        {opt.icon} {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {filteredDishes.length > 0 ? (
            <div className="space-y-3">
              {filteredDishes.map((dish) => (
                <div
                  key={dish.id}
                  onClick={() => handleOpenDish(dish)}
                  className={`bg-[#121214] border border-gray-800/90 hover:border-orange-500/40 rounded-3xl p-3.5 flex gap-3.5 items-center shadow-lg cursor-pointer transition-all hover:scale-[1.01] ${
                    dish.availability !== "Available" ? "opacity-60" : ""
                  }`}
                >
                  {/* Dish Media Thumbnail */}
                  <div className="w-20 h-20 rounded-2xl bg-black border border-gray-800 overflow-hidden shrink-0 relative shadow-inner">
                    <DishMedia src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                    <span className="absolute top-1.5 left-1.5 text-xs bg-black/70 backdrop-blur-md px-1.5 py-0.5 rounded-full">
                      {dish.dish_type === "Veg" ? "🟢" : "🔴"}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(dish.id); }}
                      className="absolute top-1.5 right-1.5"
                    >
                      <Heart size={12} className={isFavorite(dish.id) ? "text-red-500 fill-red-500" : "text-white/40"} />
                    </button>
                  </div>

                  {/* Dish Main Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                      {dish.chef_special && (
                        <span className="text-[9px] bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded-full font-bold">Special</span>
                      )}
                      {dish.best_seller && (
                        <span className="text-[9px] bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded-full font-bold">Best Seller</span>
                      )}
                      {dish.new_arrival && (
                        <span className="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full font-bold">New</span>
                      )}
                      {renderSpiceIndicator(dish.spice_level)}
                    </div>

                    <h4 className="font-extrabold text-sm text-white truncate">{dish.name}</h4>
                    <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5">{dish.short_description || dish.full_description || "Prepared fresh in house."}</p>
                    
                    {dish.availability !== "Available" && (
                      <p className="text-[10px] text-red-400 font-bold mt-0.5">Currently Unavailable</p>
                    )}

                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-base font-black text-white">{meta.currency}{dish.price}</span>
                        {dish.discount_price && (
                          <span className="text-xs text-gray-500 line-through">{meta.currency}{dish.discount_price}</span>
                        )}
                      </div>

                      <span className="text-[10px] font-bold text-orange-400 flex items-center gap-0.5">
                        Details & Ingredients <ChevronRight size={12} />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#121214] border border-gray-800 rounded-3xl p-8 text-center space-y-2">
              <UtensilsCrossed size={32} className="text-gray-600 mx-auto" />
              <p className="text-xs font-bold text-gray-400">
                {search ? "No dishes found. Try another search." : "No dishes match your selected filter."}
              </p>
            </div>
          )}
        </div>

        {/* Restaurant Info Footer */}
        <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4 mt-4 space-y-2 text-center">
          <p className="text-[11px] text-gray-400 font-medium">
            <MapPin size={10} className="inline mr-1" />{meta.address}
          </p>
          <p className="text-[10px] text-gray-500">
            <Clock size={10} className="inline mr-1" />{meta.opening_time} — {meta.closing_time}
          </p>
          <p className="text-[9px] text-gray-600 pt-1">Powered by <span className="font-bold text-gray-500">ServIQ</span></p>
        </div>

      </main>

      {/* Close sort menu on outside click */}
      {showSortMenu && (
        <div className="fixed inset-0 z-20" onClick={() => setShowSortMenu(false)} />
      )}

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-[#101012]/95 backdrop-blur-md border-t border-gray-800 max-w-md mx-auto">
        <div className="flex items-center justify-around py-2">
          {[
            { id: "home" as BottomTab, icon: <Home size={18} />, label: "Home" },
            { id: "menu" as BottomTab, icon: <BookOpen size={18} />, label: "Menu" },
            { id: "search" as BottomTab, icon: <Search size={18} />, label: "Search" },
            { id: "ai" as BottomTab, icon: <Bot size={18} />, label: "AI" },
            { id: "more" as BottomTab, icon: <MoreHorizontal size={18} />, label: "More" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all ${
                activeTab === tab.id
                  ? "text-orange-400"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {tab.icon}
              <span className="text-[9px] font-bold">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* "I've Decided" floating above nav */}
        <div className="absolute -top-12 left-4 right-4">
          <button
            onClick={() => setShowWaiterDecidedPrompt(true)}
            className="w-full py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-2xl text-xs font-black shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95"
          >
            <CheckCircle2 size={16} />
            <span>I've Decided — Call Waiter to Order</span>
          </button>
        </div>
      </nav>

      {/* Floating AI Assistant Trigger Button */}
      <button
        onClick={() => {
          setAiInitialQuery("");
          setIsAIModalOpen(true);
        }}
        className="fixed bottom-32 right-4 z-40 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs px-3.5 py-2.5 rounded-full shadow-2xl shadow-orange-500/40 flex items-center gap-1.5 border border-white/20 transition-transform active:scale-95 animate-bounce"
      >
        <Bot size={16} />
        <span>Ask AI</span>
      </button>

      {/* Dish Detail Customer Modal */}
      <CustomerDishModal
        dish={selectedDish}
        isOpen={isDishModalOpen}
        onClose={() => setIsDishModalOpen(false)}
        allDishes={dishes}
        onSelectDish={(d) => {
          setSelectedDish(d);
          setIsDishModalOpen(true);
        }}
        onAskAIAboutDish={(qText) => {
          setAiInitialQuery(qText);
          setIsAIModalOpen(true);
        }}
        currency={meta.currency}
      />

      {/* AI Assistant Chat Modal */}
      <AIAssistantModal
        token={token}
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        guestCount={guestCount}
        restaurantName={meta.restaurant_name}
        tableNumber={meta.table_number}
        initialQuery={aiInitialQuery}
        onSelectDish={(d) => {
          setIsAIModalOpen(false);
          handleOpenDish(d);
        }}
      />

      {/* Personalized Dining Modes Modal */}
      <DiningModesModal
        isOpen={isDiningModesOpen}
        onClose={() => setIsDiningModesOpen(false)}
        guestCount={guestCount}
        currency={meta.currency}
        onApplyMode={(mode, budget) => {
          const budgetText = budget ? ` with budget ${meta.currency}${budget}` : "";
          setAiInitialQuery(`Recommend ${mode}${budgetText} for ${guestCount} guests`);
          setIsAIModalOpen(true);
        }}
      />

      {/* Waiter Call Confirmation Toast Modal */}
      {showWaiterDecidedPrompt && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-orange-500/40 rounded-3xl p-6 text-center space-y-3 max-w-xs shadow-2xl animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-orange-500/20 border border-orange-500/30 text-orange-400 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 size={32} className="animate-bounce" />
            </div>
            <h3 className="font-black text-base text-white">Call Your Waiter</h3>
            <p className="text-xs text-gray-300 leading-relaxed">
              You're all set! Please call your waiter to Table <span className="font-bold text-orange-400">{meta.table_number}</span> to record your order.
            </p>
            <button
              onClick={() => setShowWaiterDecidedPrompt(false)}
              className="w-full py-2.5 bg-orange-500 text-white rounded-xl font-bold text-xs shadow-md mt-2"
            >
              Okay, Thanks
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
