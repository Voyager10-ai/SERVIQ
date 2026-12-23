"use client";

import { useState, useEffect } from "react";
import { X, Search, Plus, Minus, Utensils, MessageSquare, ShoppingBag, Loader2, Info, ChevronDown, ChevronUp } from "lucide-react";
import { Dish, Category, Table } from "@/types";
import api from "@/lib/api";
import { DishMedia } from "@/components/menu/dish-media";

interface TakeOrderModalProps {
  table: Table | null;
  isOpen: boolean;
  onClose: () => void;
  onOrderConfirmed: () => void;
}

interface CartItem {
  dish: Dish;
  quantity: number;
  special_instructions: string;
}

// Fallback 3-4 Main Ingredients for menu dishes if DB ingredients list is empty
const DISH_INGREDIENTS_MAP: Record<string, string[]> = {
  "paneer butter masala": ["Cottage Cheese (Paneer)", "Fresh Tomatoes", "Pure Butter & Cream", "Kasuri Methi"],
  "paneer tikka angara": ["Grill Marinated Paneer", "Charcoal Dhungar Smoke", "Kashmiri Red Chili", "Hung Curd & Spices"],
  "paneer chilli": ["Crispy Fried Paneer", "Dark Soy Sauce", "Green Chili & Garlic", "Crisp Bell Peppers"],
  "paneer kadai": ["Fresh Paneer Cubes", "Coarse Kadai Masala", "Diced Capsicum & Onions", "Tomato Curry"],
  "artisanal cold brew coffee": ["100% Arabica Beans", "Filtered Cold Water", "Fresh Whole Milk", "Natural Sweetener"],
  "mango lassi supreme": ["Alphonso Mango Pulp", "Thick Fresh Yogurt", "Cardamom Powder", "Saffron Threads"],
  "wood-fired artisanal pizza": ["Slow-Fermented Dough", "San Marzano Sauce", "Fresh Mozzarella", "Italian Basil"],
};

export function TakeOrderModal({
  table,
  isOpen,
  onClose,
  onOrderConfirmed,
}: TakeOrderModalProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeInstructionDishId, setActiveInstructionDishId] = useState<string | null>(null);
  const [selectedDishIngredientsId, setSelectedDishIngredientsId] = useState<string | null>(null);
  const [tempNote, setTempNote] = useState("");

  useEffect(() => {
    if (isOpen && table) {
      loadMenu();
      setCart([]);
      setError("");
    }
  }, [isOpen, table]);

  const loadMenu = async () => {
    setLoading(true);
    try {
      const [catRes, dishRes] = await Promise.all([
        api.get("/categories"),
        api.get("/dishes"),
      ]);
      setCategories(catRes.data || []);
      setDishes(dishRes.data || []);
    } catch (err: any) {
      setError("Failed to load menu dishes.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !table) return null;

  const filteredDishes = dishes.filter((d) => {
    if (d.status !== "Published" || d.availability === "Out of Stock") return false;
    if (selectedCatId && d.category_id !== selectedCatId) return false;
    if (search) {
      const q = search.toLowerCase();
      const matchName = d.name.toLowerCase().includes(q);
      const matchDesc = (d.short_description || "").toLowerCase().includes(q);
      if (!matchName && !matchDesc) return false;
    }
    return true;
  });

  const handleAddToCart = (dish: Dish, note: string = "") => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.dish.id === dish.id && i.special_instructions === note
      );
      if (existingIdx > -1) {
        const copy = [...prev];
        copy[existingIdx].quantity += 1;
        return copy;
      }
      return [...prev, { dish, quantity: 1, special_instructions: note }];
    });
  };

  const handleUpdateQuantity = (dishId: string, note: string, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.dish.id === dishId && item.special_instructions === note) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const subtotal = cart.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + tax;

  const handleConfirmOrder = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setError("");

    try {
      // 1. Create Order for Table
      const createRes = await api.post("/orders", {
        table_id: table.id,
        guest_count: table.capacity || 2,
        notes: "Waiter Order Confirmation"
      });
      const orderId = createRes.data.order.id;

      // 2. Add each item
      for (const item of cart) {
        await api.post(`/orders/${orderId}/items`, {
          dish_id: item.dish.id,
          quantity: item.quantity,
          special_instructions: item.special_instructions || null
        });
      }

      // 3. Update status to Order Confirmed
      await api.patch(`/orders/${orderId}/status`, {
        status: "Order Confirmed",
        event_note: "Waiter confirmed order and dispatched to Kitchen."
      });

      onOrderConfirmed();
      onClose();
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      if (typeof detail === "object" && detail !== null) {
        setError(detail.message || JSON.stringify(detail));
      } else {
        setError(typeof detail === "string" ? detail : "Failed to confirm order.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getMainIngredients = (dish: Dish): string[] => {
    if (dish.ingredients && dish.ingredients.length > 0) {
      return dish.ingredients.slice(0, 4).map((i) => i.ingredient_name);
    }
    const nameKey = dish.name.toLowerCase().trim();
    if (DISH_INGREDIENTS_MAP[nameKey]) {
      return DISH_INGREDIENTS_MAP[nameKey];
    }
    // General fallback 3-4 ingredients
    return ["Fresh Produce", "Chef Secret Spices", "Pure Butter / Oil", "House Sauce"];
  };

  const INSTRUCTION_PRESETS = ["Less Spicy 🌶️", "No Onion 🧅", "Extra Cheese 🧀", "No Garlic 🧄", "Less Oil 🛢️"];

  return (
    <div className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#121214] text-white border border-gray-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl relative">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-gray-900 via-black to-gray-900 p-4 border-b border-gray-800 flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-black text-base flex items-center gap-2">
              <ShoppingBag size={18} className="text-orange-400" />
              <span>Take Order — Table T{table.table_number}</span>
            </h3>
            <p className="text-xs text-gray-400">Capacity: {table.capacity} Guests • Floor: Main Dining</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* Left: Dish Selector & Menu */}
          <div className="flex-1 p-4 flex flex-col overflow-hidden border-b md:border-b-0 md:border-r border-gray-800">
            
            {/* Search & Categories */}
            <div className="space-y-3 shrink-0 mb-3">
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search dishes by name (e.g. Paneer, Butter Naan)..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-2xl py-2.5 pl-10 pr-4 text-xs text-white placeholder:text-gray-500 outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCatId(null)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                    selectedCatId === null ? "bg-orange-500 text-white" : "bg-gray-900 text-gray-400 border border-gray-800"
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCatId(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                      selectedCatId === cat.id ? "bg-orange-500 text-white" : "bg-gray-900 text-gray-400 border border-gray-800"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Dishes Grid */}
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pr-1">
              {loading ? (
                <div className="flex items-center justify-center p-8 text-xs text-gray-400 gap-2">
                  <Loader2 size={18} className="animate-spin text-orange-500" /> Loading menu...
                </div>
              ) : filteredDishes.length > 0 ? (
                filteredDishes.map((dish) => {
                  const cartEntry = cart.find((i) => i.dish.id === dish.id);
                  const isNoteOpen = activeInstructionDishId === dish.id;
                  const isIngredientsOpen = selectedDishIngredientsId === dish.id;
                  const mainIngs = getMainIngredients(dish);

                  return (
                    <div
                      key={dish.id}
                      className={`bg-gray-900/80 border transition-all duration-200 p-3 rounded-2xl flex flex-col gap-2 ${
                        isIngredientsOpen ? "border-orange-500/60 bg-gray-900/95" : "border-gray-800/80 hover:border-gray-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        {/* Clickable Dish Title & Info */}
                        <div
                          onClick={() => setSelectedDishIngredientsId(isIngredientsOpen ? null : dish.id)}
                          className="flex items-center gap-3 min-w-0 cursor-pointer group flex-1"
                        >
                          <div className="w-12 h-12 rounded-xl bg-black border border-gray-800 overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                            <DishMedia src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="truncate">
                            <h5 className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                              <span className="group-hover:text-orange-400 transition-colors">{dish.name}</span>
                              <span className="text-[10px] text-gray-400 font-normal">
                                ({dish.dish_type === "Veg" ? "🟢 Veg" : "🔴 Non-Veg"})
                              </span>
                            </h5>
                            <p className="text-[10px] text-gray-400 font-semibold mt-0.5 flex items-center gap-2">
                              <span>₹{dish.price} • {dish.portion_size}</span>
                              <span className="text-orange-400 font-bold hover:underline flex items-center gap-0.5">
                                <Info size={11} />
                                {isIngredientsOpen ? "Hide Ingredients" : "View Ingredients"}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Add / Adjust Controls */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setActiveInstructionDishId(isNoteOpen ? null : dish.id)}
                            className="p-1.5 text-gray-400 hover:text-orange-400 rounded-lg hover:bg-gray-800 transition-colors"
                            title="Add Special Note"
                          >
                            <MessageSquare size={16} />
                          </button>

                          {cartEntry ? (
                            <div className="flex items-center gap-1 bg-black border border-gray-800 rounded-xl p-1">
                              <button
                                onClick={() => handleUpdateQuantity(dish.id, cartEntry.special_instructions, -1)}
                                className="w-6 h-6 rounded-lg bg-gray-800 text-white flex items-center justify-center hover:bg-gray-700"
                              >
                                <Minus size={12} />
                              </button>
                              <span className="w-6 text-center text-xs font-bold text-orange-400">{cartEntry.quantity}</span>
                              <button
                                onClick={() => handleUpdateQuantity(dish.id, cartEntry.special_instructions, 1)}
                                className="w-6 h-6 rounded-lg bg-orange-500 text-white flex items-center justify-center hover:bg-orange-600"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleAddToCart(dish)}
                              className="px-3 py-1.5 bg-orange-500/20 text-orange-400 hover:bg-orange-500 hover:text-white border border-orange-500/40 rounded-xl text-xs font-bold transition-all active:scale-95"
                            >
                              + Add
                            </button>
                          )}
                        </div>
                      </div>

                      {/* SLIDE-DOWN INGREDIENTS BAR (3 to 4 Main Ingredients) */}
                      {isIngredientsOpen && (
                        <div className="bg-black/80 border border-orange-500/40 rounded-xl p-3 space-y-2 animate-in slide-in-from-top-2 duration-200">
                          <div className="flex items-center justify-between border-b border-gray-800/80 pb-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-1">
                              <Utensils size={12} /> Main Ingredients ({mainIngs.length})
                            </span>
                            <span className="text-[10px] text-gray-400 font-semibold">
                              {dish.dish_type} • {dish.portion_size}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {mainIngs.map((ing, idx) => (
                              <span
                                key={idx}
                                className="bg-orange-500/10 border border-orange-500/30 text-orange-200 text-[11px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-orange-400"></span>
                                {ing}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Special Instructions Expandable Panel */}
                      {isNoteOpen && (
                        <div className="bg-black/60 p-2.5 rounded-xl border border-gray-800 space-y-2 animate-fade-in text-xs">
                          <p className="text-[10px] font-bold text-gray-400 uppercase">Special Instructions</p>
                          <div className="flex flex-wrap gap-1.5">
                            {INSTRUCTION_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => {
                                  handleAddToCart(dish, preset);
                                  setActiveInstructionDishId(null);
                                }}
                                className="text-[10px] bg-gray-900 border border-gray-800 hover:border-orange-500 px-2.5 py-1 rounded-lg text-gray-300 font-semibold"
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-2 pt-1">
                            <input
                              type="text"
                              placeholder="Custom instruction note..."
                              value={tempNote}
                              onChange={(e) => setTempNote(e.target.value)}
                              className="flex-1 bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1 text-xs text-white placeholder:text-gray-500 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (tempNote.trim()) {
                                  handleAddToCart(dish, tempNote.trim());
                                  setTempNote("");
                                  setActiveInstructionDishId(null);
                                }
                              }}
                              className="px-3 py-1 bg-orange-500 text-white font-bold rounded-lg text-xs"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-xs text-gray-500">No matching dishes found.</div>
              )}
            </div>

          </div>

          {/* Right: Cart Summary Panel */}
          <div className="w-full md:w-80 bg-gray-950 p-4 flex flex-col justify-between border-t md:border-t-0 border-gray-800 shrink-0">
            <div>
              <h4 className="font-black text-sm text-white mb-3 flex items-center justify-between">
                <span>Order Summary</span>
                <span className="text-xs text-orange-400 font-bold">{cart.length} Items</span>
              </h4>

              {cart.length === 0 ? (
                <div className="text-center py-12 text-gray-500 space-y-2">
                  <Utensils size={28} className="mx-auto text-gray-700" />
                  <p className="text-xs">No items added to order yet.</p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 no-scrollbar">
                  {cart.map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-gray-900 border border-gray-800 rounded-xl p-2.5 flex items-center justify-between text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-white truncate">{item.dish.name}</p>
                        {item.special_instructions && (
                          <p className="text-[10px] text-orange-400 font-medium italic truncate">
                            &quot;{item.special_instructions}&quot;
                          </p>
                        )}
                        <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
                          ₹{item.dish.price} x {item.quantity} = ₹{item.dish.price * item.quantity}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 bg-black border border-gray-800 rounded-lg p-0.5 shrink-0">
                        <button
                          onClick={() => handleUpdateQuantity(item.dish.id, item.special_instructions, -1)}
                          className="w-5 h-5 rounded bg-gray-800 text-white flex items-center justify-center hover:bg-gray-700"
                        >
                          <Minus size={10} />
                        </button>
                        <span className="w-5 text-center text-xs font-bold text-orange-400">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdateQuantity(item.dish.id, item.special_instructions, 1)}
                          className="w-5 h-5 rounded bg-orange-500 text-white flex items-center justify-center hover:bg-orange-600"
                        >
                          <Plus size={10} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Total & Confirm Button */}
            <div className="pt-4 border-t border-gray-800 space-y-3">
              {error && (
                <p className="text-xs text-red-400 font-medium bg-red-500/10 p-2 rounded-lg border border-red-500/20">
                  {typeof error === "string" ? error : (error as any)?.message || JSON.stringify(error)}
                </p>
              )}

              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Taxes (5% GST)</span>
                  <span>₹{tax}</span>
                </div>
                <div className="flex justify-between font-black text-sm text-white pt-2 border-t border-gray-800">
                  <span>Estimated Total</span>
                  <span className="text-orange-400">₹{total}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirmOrder}
                disabled={cart.length === 0 || submitting}
                className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-xs sm:text-sm rounded-2xl shadow-xl shadow-orange-500/25 transition-transform active:scale-95 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Processing Order...</span>
                  </>
                ) : (
                  <span>Confirm Order & Send to Kitchen</span>
                )}
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
