"use client";

import { useState } from "react";
import { X, Sparkles, Award, Flame, Leaf, Clock, Users, ShieldAlert, ChevronRight, Bot, Star, CheckCircle, Bell } from "lucide-react";
import { Dish } from "@/types";
import { DishMedia } from "@/components/menu/dish-media";

interface CustomerDishModalProps {
  dish: Dish | null;
  isOpen: boolean;
  onClose: () => void;
  allDishes?: Dish[];
  onSelectDish?: (dish: Dish) => void;
  onAskAIAboutDish?: (dishName: string) => void;
  currency?: string;
}

export function CustomerDishModal({
  dish,
  isOpen,
  onClose,
  allDishes = [],
  onSelectDish,
  onAskAIAboutDish,
  currency = "₹",
}: CustomerDishModalProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showWaiterPrompt, setShowWaiterPrompt] = useState(false);

  if (!isOpen || !dish) return null;

  const images = dish.images && dish.images.length > 0
    ? [dish.image, ...dish.images.map((i) => i.image_url)].filter(Boolean) as string[]
    : [dish.image].filter(Boolean) as string[];

  const currentImage = images[selectedImageIndex] || dish.image;

  // Visual Spice Level
  const getSpiceBadge = (level: string) => {
    switch (level) {
      case "Mild":
        return <span className="text-xs font-bold text-green-400 flex items-center gap-1 bg-green-950/60 border border-green-800 px-2.5 py-1 rounded-full">🟢 Mild Spice</span>;
      case "Medium":
        return <span className="text-xs font-bold text-yellow-400 flex items-center gap-1 bg-yellow-950/60 border border-yellow-800 px-2.5 py-1 rounded-full">🟡 Medium Spice</span>;
      case "Hot":
        return <span className="text-xs font-bold text-orange-400 flex items-center gap-1 bg-orange-950/60 border border-orange-800 px-2.5 py-1 rounded-full">🟠 Hot & Spicy</span>;
      case "Very Hot":
        return <span className="text-xs font-bold text-red-400 flex items-center gap-1 bg-red-950/60 border border-red-800 px-2.5 py-1 rounded-full animate-pulse">🔴 Very Hot & Fiery</span>;
      default:
        return <span className="text-xs font-bold text-gray-400 bg-gray-900 px-2.5 py-1 rounded-full">{level}</span>;
    }
  };

  // Recommended pairings
  const pairings = allDishes.filter((d) => dish.pairing_dish_ids?.includes(d.id));

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#121212] text-white border border-gray-800/80 rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-2xl relative">
        
        {/* Sticky Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-30 w-9 h-9 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-black transition-colors"
        >
          <X size={18} />
        </button>

        {/* Scrollable Container */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pb-6">
          
          {/* Main Media Header Gallery */}
          <div className="relative w-full h-64 sm:h-72 bg-black border-b border-gray-800 overflow-hidden">
            <DishMedia src={currentImage} alt={dish.name} className="w-full h-full object-cover" />

            {/* Badges Overlay */}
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

            {/* Thumbnails list if multiple images */}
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

          {/* Dish Basic Details Header */}
          <div className="px-5 pt-1 space-y-2">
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

            <p className="text-xs text-gray-300 leading-relaxed font-normal pt-1">
              {dish.full_description || dish.short_description || "A signature creation prepared using finest ingredients."}
            </p>

            {/* Ask AI About This Dish Trigger Button */}
            {onAskAIAboutDish && (
              <button
                onClick={() => {
                  onClose();
                  onAskAIAboutDish(`What makes ${dish.name} special?`);
                }}
                className="w-full py-2 px-3 bg-gradient-to-r from-orange-500/20 to-amber-500/20 hover:from-orange-500/30 hover:to-amber-500/30 border border-orange-500/40 text-orange-300 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors mt-2"
              >
                <Bot size={16} className="text-orange-400" /> Ask AI About This Dish
              </button>
            )}
          </div>

          {/* Spice Level & Suitable Portion Info */}
          <div className="px-5 grid grid-cols-2 gap-3">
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

          {/* Ingredients Section */}
          {dish.ingredients && dish.ingredients.length > 0 && (
            <div className="px-5 space-y-2">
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

          {/* Nutrition Information */}
          {dish.nutrition && (
            <div className="px-5 space-y-2">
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
            </div>
          )}

          {/* Allergens Notice */}
          {dish.nutrition?.allergens && dish.nutrition.allergens.length > 0 && (
            <div className="px-5">
              <div className="bg-red-950/30 border border-red-800/40 rounded-2xl p-3 flex items-start gap-2.5 text-red-300">
                <ShieldAlert size={18} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-extrabold">Allergen Warning</p>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    Contains: <span className="font-bold underline">{dish.nutrition.allergens.join(", ")}</span>. Please inform staff of severe allergies.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Customer Reviews Section */}
          <div className="px-5 space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase text-gray-400 tracking-wider">Customer Reviews</h4>
              <div className="flex items-center gap-1 text-xs font-extrabold text-amber-400">
                <Star size={12} className="fill-amber-400" /> 4.9 <span className="text-[10px] text-gray-500 font-medium">(124 reviews)</span>
              </div>
            </div>
            <div className="bg-black/60 border border-gray-800/80 rounded-2xl p-3 space-y-2">
              <div className="flex justify-between items-start text-[11px]">
                <span className="font-bold text-gray-200">"Rich flavor & perfect spice level!"</span>
                <span className="text-amber-400 font-extrabold flex items-center">4.9 ⭐</span>
              </div>
              <p className="text-[10px] text-gray-400">Verified Diner • Table 12</p>
              <div className="pt-1 border-t border-gray-800/60 text-[10px] text-orange-400/90 font-medium">
                💬 <span className="font-bold">Owner Reply:</span> Thank you! Freshly roasted in our traditional tandoor daily.
              </div>
            </div>
          </div>

          {/* Recommended Pairings Section */}
          {pairings.length > 0 && (
            <div className="px-5 space-y-2 pt-1">
              <h4 className="text-xs font-black uppercase text-gray-400 tracking-wider">Frequently Ordered Together</h4>
              <div className="space-y-2">
                {pairings.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => onSelectDish && onSelectDish(p)}
                    className="bg-gray-900/90 border border-gray-800/80 hover:border-orange-500/40 p-2.5 rounded-2xl flex items-center justify-between cursor-pointer transition-all hover:scale-[1.01]"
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
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer Action: "I've Decided" Placeholder Button */}
        <div className="p-3 bg-gray-950 border-t border-gray-800 flex items-center gap-2">
          <button
            onClick={() => setShowWaiterPrompt(true)}
            className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-black shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95"
          >
            <CheckCircle size={16} />
            <span>I've Decided — Call Waiter</span>
          </button>
        </div>

        {/* Waiter Prompt Modal */}
        {showWaiterPrompt && (
          <div className="absolute inset-0 z-40 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-gray-900 border border-orange-500/40 rounded-3xl p-6 text-center space-y-3 max-w-xs shadow-2xl animate-fade-in">
              <div className="w-14 h-14 rounded-full bg-orange-500/20 border border-orange-500/30 text-orange-400 flex items-center justify-center mx-auto shadow-inner">
                <Bell size={28} className="animate-bounce" />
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
    </div>
  );
}
