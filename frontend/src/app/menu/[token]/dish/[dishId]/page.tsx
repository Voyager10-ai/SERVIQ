"use client";

import { useEffect, useState, use } from "react";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Clock,
  Users,
  ShieldAlert,
  ChevronRight,
  Bot,
  Star,
  Heart,
  Sparkles,
  Award,
  CheckCircle
} from "lucide-react";
import api from "@/lib/api";
import { Dish } from "@/types";
import { DishMedia } from "@/components/menu/dish-media";
import { AIAssistantModal } from "@/components/qr-menu/ai-assistant-modal";
import { useFavorites } from "@/hooks/use-favorites";
import { DishDetailSkeleton } from "@/components/qr-menu/skeleton-loaders";

interface DishDetail extends Dish {
  reviews?: {
    average_rating: number;
    total_count: number;
    items: {
      id: string;
      customer_name: string;
      rating: number;
      review: string | null;
      owner_reply: string | null;
      created_at: string | null;
    }[];
  };
  pairing_dishes?: Dish[];
  currency?: string;
}

export default function DishDetailPage({ params }: { params: Promise<{ token: string; dishId: string }> }) {
  const resolvedParams = use(params);
  const { token, dishId } = resolvedParams;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dish, setDish] = useState<DishDetail | null>(null);
  const [restaurantName, setRestaurantName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [currency, setCurrency] = useState("₹");

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [showWaiterPrompt, setShowWaiterPrompt] = useState(false);

  const { toggleFavorite, isFavorite } = useFavorites();

  useEffect(() => {
    loadDish();
  }, [token, dishId]);

  const loadDish = async () => {
    setLoading(true);
    setError("");
    try {
      const valRes = await api.get(`/public/menu/validate/${token}`);
      setRestaurantName(valRes.data.restaurant_name);
      setTableNumber(valRes.data.table_number);
      setCurrency(valRes.data.currency || "₹");

      const dishRes = await api.get(`/public/menu/${token}/dishes/${dishId}`);
      setDish(dishRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Dish not found or unavailable.");
    } finally {
      setLoading(false);
    }
  };

  const getSpiceBadge = (level: string) => {
    switch (level) {
      case "Mild": return <span className="text-xs font-bold text-green-400 flex items-center gap-1 bg-green-950/60 border border-green-800 px-2.5 py-1 rounded-full">🟢 Mild Spice</span>;
      case "Medium": return <span className="text-xs font-bold text-yellow-400 flex items-center gap-1 bg-yellow-950/60 border border-yellow-800 px-2.5 py-1 rounded-full">🟡 Medium Spice</span>;
      case "Hot": return <span className="text-xs font-bold text-orange-400 flex items-center gap-1 bg-orange-950/60 border border-orange-800 px-2.5 py-1 rounded-full">🟠 Hot & Spicy</span>;
      case "Very Hot": return <span className="text-xs font-bold text-red-400 flex items-center gap-1 bg-red-950/60 border border-red-800 px-2.5 py-1 rounded-full animate-pulse">🔴 Very Hot & Fiery</span>;
      default: return <span className="text-xs font-bold text-gray-400 bg-gray-900 px-2.5 py-1 rounded-full">{level}</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-white">
        <DishDetailSkeleton />
      </div>
    );
  }

  if (error || !dish) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle size={40} className="text-red-400 mb-4" />
        <h2 className="text-xl font-black mb-2">Dish Not Found</h2>
        <p className="text-xs text-gray-400 mb-4">{error}</p>
        <a href={`/menu/${token}`} className="px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-2xl font-extrabold text-xs">
          ← Back to Menu
        </a>
      </div>
    );
  }

  const images = dish.images && dish.images.length > 0
    ? [dish.image, ...dish.images.map((i) => i.image_url)].filter(Boolean) as string[]
    : [dish.image].filter(Boolean) as string[];
  const currentImage = images[selectedImageIndex] || dish.image;

  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans pb-6">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#101012]/95 backdrop-blur-md border-b border-gray-800/80 px-4 py-3 shadow-xl flex items-center gap-3">
        <a href={`/menu/${token}`} className="p-1.5 bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 transition-colors">
          <ArrowLeft size={18} />
        </a>
        <div className="flex-1 min-w-0">
          <h1 className="font-black text-sm truncate">{dish.name}</h1>
          <p className="text-[10px] text-gray-400">{restaurantName} • Table {tableNumber}</p>
        </div>
        <button onClick={() => toggleFavorite(dish.id)} className="p-2">
          <Heart size={20} className={isFavorite(dish.id) ? "text-red-500 fill-red-500" : "text-gray-500"} />
        </button>
      </header>

      {/* Hero Image */}
      <div className="relative w-full h-64 sm:h-72 bg-black overflow-hidden">
        <DishMedia src={currentImage} alt={dish.name} className="w-full h-full object-cover" />
        
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-20">
          <span className="text-xs font-black bg-black/80 backdrop-blur-md text-white border border-white/20 px-2.5 py-1 rounded-full">
            {dish.dish_type === "Veg" ? "🟢 Veg" : dish.dish_type === "Non Veg" ? "🔴 Non-Veg" : dish.dish_type}
          </span>
          {dish.chef_special && (
            <span className="text-xs font-bold bg-purple-900/90 text-purple-200 border border-purple-500/40 px-2.5 py-1 rounded-full backdrop-blur-md flex items-center gap-1">
              <Sparkles size={12} /> Chef Special
            </span>
          )}
          {dish.best_seller && (
            <span className="text-xs font-bold bg-amber-900/90 text-amber-200 border border-amber-500/40 px-2.5 py-1 rounded-full backdrop-blur-md flex items-center gap-1">
              <Award size={12} /> Best Seller
            </span>
          )}
        </div>

        {/* Image thumbnails */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/60 backdrop-blur-md p-1.5 rounded-full border border-white/10 z-20">
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedImageIndex(idx)}
                className={`w-6 h-6 rounded-full overflow-hidden border-2 transition-transform ${
                  selectedImageIndex === idx ? "border-orange-500 scale-110" : "border-gray-600 opacity-60"
                }`}
              >
                <DishMedia src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="max-w-md mx-auto px-4 pt-4 space-y-4">
        {/* Title & Price */}
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black tracking-tight">{dish.name}</h2>
              <p className="text-xs text-orange-400 font-extrabold flex items-center gap-1.5 mt-1">
                <Clock size={14} /> {dish.preparation_notes || "Prepared fresh after your order."}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-2xl font-black text-orange-500">{currency}{dish.price}</span>
              {dish.discount_price && (
                <p className="text-xs text-gray-500 line-through font-bold">{currency}{dish.discount_price}</p>
              )}
            </div>
          </div>

          <p className="text-xs text-gray-300 leading-relaxed">
            {dish.full_description || dish.short_description || "A signature creation prepared using finest ingredients."}
          </p>

          {/* Ask AI */}
          <button
            onClick={() => setIsAIModalOpen(true)}
            className="w-full py-2 px-3 bg-gradient-to-r from-orange-500/20 to-amber-500/20 hover:from-orange-500/30 hover:to-amber-500/30 border border-orange-500/40 text-orange-300 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Bot size={16} className="text-orange-400" /> Ask AI About This Dish
          </button>
        </div>

        {/* Spice & Portion */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-black/50 border border-gray-800/80 rounded-2xl p-3 flex flex-col justify-center">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Spice Rating</span>
            {getSpiceBadge(dish.spice_level)}
          </div>
          <div className="bg-black/50 border border-gray-800/80 rounded-2xl p-3 flex flex-col justify-center">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Portion & Serves</span>
            <p className="text-xs font-extrabold text-white flex items-center gap-1">
              <Users size={14} className="text-amber-400" /> {dish.portion_size} ({dish.serves})
            </p>
          </div>
        </div>

        {/* Ingredients */}
        {dish.ingredients && dish.ingredients.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase text-gray-400 tracking-wider">Key Ingredients</h4>
            <div className="flex flex-wrap gap-1.5">
              {dish.ingredients.map((ing, idx) => (
                <span key={idx} className="bg-gray-900 text-gray-200 border border-gray-800 px-3 py-1 rounded-xl text-xs font-semibold">
                  {ing.ingredient_name} {ing.quantity ? `(${ing.quantity})` : ""}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Nutrition */}
        {dish.nutrition && (
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase text-gray-400 tracking-wider">Nutrition & Health Info</h4>
            <div className="grid grid-cols-4 gap-2 bg-black/60 border border-gray-800/80 rounded-2xl p-3 text-center">
              <div>
                <p className="text-[10px] text-gray-400 font-bold">Calories</p>
                <p className="text-sm font-black text-orange-400">{dish.nutrition.calories ?? "—"}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-bold">Protein</p>
                <p className="text-sm font-black text-emerald-400">{dish.nutrition.protein ? `${dish.nutrition.protein}g` : "—"}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-bold">Carbs</p>
                <p className="text-sm font-black text-amber-400">{dish.nutrition.carbs ? `${dish.nutrition.carbs}g` : "—"}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-bold">Fat</p>
                <p className="text-sm font-black text-purple-400">{dish.nutrition.fat ? `${dish.nutrition.fat}g` : "—"}</p>
              </div>
            </div>
            {(dish.nutrition.fiber || dish.nutrition.sugar || dish.nutrition.sodium) && (
              <div className="grid grid-cols-3 gap-2 bg-black/40 border border-gray-800/60 rounded-xl p-2 text-center">
                {dish.nutrition.fiber && <div><p className="text-[9px] text-gray-500">Fiber</p><p className="text-xs font-bold text-green-400">{dish.nutrition.fiber}g</p></div>}
                {dish.nutrition.sugar && <div><p className="text-[9px] text-gray-500">Sugar</p><p className="text-xs font-bold text-pink-400">{dish.nutrition.sugar}g</p></div>}
                {dish.nutrition.sodium && <div><p className="text-[9px] text-gray-500">Sodium</p><p className="text-xs font-bold text-blue-400">{dish.nutrition.sodium}mg</p></div>}
              </div>
            )}
          </div>
        )}

        {/* Allergens */}
        {dish.nutrition?.allergens && dish.nutrition.allergens.length > 0 && (
          <div className="bg-red-950/30 border border-red-800/40 rounded-2xl p-3 flex items-start gap-2.5 text-red-300">
            <ShieldAlert size={18} className="text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-extrabold">Allergen Warning</p>
              <p className="text-[11px] opacity-90 mt-0.5">
                Contains: <span className="font-bold underline">{dish.nutrition.allergens.join(", ")}</span>. Please inform staff of severe allergies.
              </p>
            </div>
          </div>
        )}

        {/* Reviews from DB */}
        {dish.reviews && dish.reviews.total_count > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase text-gray-400 tracking-wider">Customer Reviews</h4>
              <div className="flex items-center gap-1 text-xs font-extrabold text-amber-400">
                <Star size={12} className="fill-amber-400" /> {dish.reviews.average_rating} <span className="text-[10px] text-gray-500 font-medium">({dish.reviews.total_count} reviews)</span>
              </div>
            </div>
            <div className="space-y-2">
              {dish.reviews.items.map((r) => (
                <div key={r.id} className="bg-black/60 border border-gray-800/80 rounded-2xl p-3 space-y-1">
                  <div className="flex justify-between items-start text-[11px]">
                    <span className="font-bold text-gray-200">"{r.review || 'Great dish!'}"</span>
                    <span className="text-amber-400 font-extrabold flex items-center">{r.rating} ⭐</span>
                  </div>
                  <p className="text-[10px] text-gray-400">{r.customer_name} • {r.created_at ? new Date(r.created_at).toLocaleDateString() : ""}</p>
                  {r.owner_reply && (
                    <div className="pt-1 border-t border-gray-800/60 text-[10px] text-orange-400/90 font-medium">
                      💬 <span className="font-bold">Owner Reply:</span> {r.owner_reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pairings */}
        {dish.pairing_dishes && dish.pairing_dishes.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase text-gray-400 tracking-wider">Frequently Ordered Together</h4>
            <div className="space-y-2">
              {dish.pairing_dishes.map((p) => (
                <a
                  key={p.id}
                  href={`/menu/${token}/dish/${p.id}`}
                  className="bg-gray-900/90 border border-gray-800/80 hover:border-orange-500/40 p-2.5 rounded-2xl flex items-center justify-between transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-black border border-gray-800 overflow-hidden shrink-0">
                      <DishMedia src={p.image} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-white">{p.name}</h5>
                      <p className="text-[10px] text-gray-400">{p.short_description || "Complements this dish"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-orange-400">{currency}{p.price}</span>
                    <ChevronRight size={16} className="text-gray-500" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Call Waiter CTA */}
        <button
          onClick={() => setShowWaiterPrompt(true)}
          className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-black shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95 mt-4"
        >
          <CheckCircle size={16} /> I've Decided — Call Waiter
        </button>
      </div>

      {/* AI Modal */}
      <AIAssistantModal
        token={token}
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        guestCount={2}
        restaurantName={restaurantName}
        tableNumber={tableNumber}
        initialQuery={`What makes ${dish.name} special?`}
        onSelectDish={() => {}}
      />

      {/* Waiter Prompt */}
      {showWaiterPrompt && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-orange-500/40 rounded-3xl p-6 text-center space-y-3 max-w-xs shadow-2xl animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-orange-500/20 border border-orange-500/30 text-orange-400 flex items-center justify-center mx-auto">
              <CheckCircle size={28} className="animate-bounce" />
            </div>
            <h3 className="font-black text-base text-white">Call Your Waiter</h3>
            <p className="text-xs text-gray-300 leading-relaxed">
              Great choice! Please inform your table waiter to place your final order for <span className="font-bold text-orange-400">{dish.name}</span>.
            </p>
            <button
              onClick={() => setShowWaiterPrompt(false)}
              className="w-full py-2.5 bg-orange-500 text-white rounded-xl font-bold text-xs shadow-md mt-2"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
