"use client";

import { useEffect, useState } from "react";
import { X, Loader2, Plus, Trash2, Upload, Sparkles, Award, Flame, Leaf, CheckCircle2, Video } from "lucide-react";
import { Category, Dish, DishType, SpiceLevel, PortionSize, AvailabilityType, DishIngredient, Nutrition } from "@/types";
import api from "@/lib/api";
import { DishMedia } from "@/components/menu/dish-media";

interface DishModalProps {
  isOpen: boolean;
  onClose: () => void;
  dish?: Dish | null;
  categories: Category[];
  allDishes: Dish[];
  defaultCategoryId?: string | null;
  onSuccess: () => void;
}

export function DishModal({
  isOpen,
  onClose,
  dish,
  categories,
  allDishes,
  defaultCategoryId,
  onSuccess,
}: DishModalProps) {
  const [activeTab, setActiveTab] = useState<"basic" | "pricing" | "media" | "ingredients" | "nutrition" | "pairings">("basic");

  // Form State
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  
  const [price, setPrice] = useState<number | "">("");
  const [discountPrice, setDiscountPrice] = useState<number | "">("");
  const [image, setImage] = useState("");
  
  const [dishType, setDishType] = useState<DishType>("Veg");
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>("Medium");
  const [portionSize, setPortionSize] = useState<PortionSize>("Single");
  const [serves, setServes] = useState("1 Person");
  const [preparationNotes, setPreparationNotes] = useState("");
  const [availability, setAvailability] = useState<AvailabilityType>("Available");
  
  const [chefSpecial, setChefSpecial] = useState(false);
  const [bestSeller, setBestSeller] = useState(false);
  const [trending, setTrending] = useState(false);
  const [recommended, setRecommended] = useState(false);
  const [newArrival, setNewArrival] = useState(false);
  const [statusState, setStatusState] = useState<"Published" | "Draft" | "Hidden">("Published");
  const [displayPriority, setDisplayPriority] = useState(0);

  // Ingredients & Submodels
  const [ingredients, setIngredients] = useState<DishIngredient[]>([]);
  const [newIngName, setNewIngName] = useState("");
  const [newIngQty, setNewIngQty] = useState("");

  // Nutrition & Allergens
  const [calories, setCalories] = useState<number | "">("");
  const [protein, setProtein] = useState<number | "">("");
  const [carbs, setCarbs] = useState<number | "">("");
  const [fat, setFat] = useState<number | "">("");
  const [fiber, setFiber] = useState<number | "">("");
  const [sugar, setSugar] = useState<number | "">("");
  const [sodium, setSodium] = useState<number | "">("");
  const [allergens, setAllergens] = useState<string[]>([]);

  // Recommended Pairings
  const [selectedPairingIds, setSelectedPairingIds] = useState<string[]>([]);

  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (dish) {
      setName(dish.name || "");
      setCategoryId(dish.category_id || "");
      setShortDescription(dish.short_description || "");
      setFullDescription(dish.full_description || "");
      setPrice(dish.price);
      setDiscountPrice(dish.discount_price ?? "");
      setImage(dish.image || "");
      setDishType(dish.dish_type || "Veg");
      setSpiceLevel(dish.spice_level || "Medium");
      setPortionSize(dish.portion_size || "Single");
      setServes(dish.serves || "1 Person");
      setPreparationNotes(dish.preparation_notes || "");
      setAvailability(dish.availability || "Available");
      setChefSpecial(dish.chef_special || false);
      setBestSeller(dish.best_seller || false);
      setTrending(dish.trending || false);
      setRecommended(dish.recommended || false);
      setNewArrival(dish.new_arrival || false);
      setStatusState(dish.status || "Published");
      setDisplayPriority(dish.display_priority || 0);

      setIngredients(dish.ingredients || []);
      setCalories(dish.nutrition?.calories ?? "");
      setProtein(dish.nutrition?.protein ?? "");
      setCarbs(dish.nutrition?.carbs ?? "");
      setFat(dish.nutrition?.fat ?? "");
      setFiber(dish.nutrition?.fiber ?? "");
      setSugar(dish.nutrition?.sugar ?? "");
      setSodium(dish.nutrition?.sodium ?? "");
      setAllergens(dish.nutrition?.allergens || []);
      setSelectedPairingIds(dish.pairing_dish_ids || []);
    } else {
      setName("");
      setCategoryId(defaultCategoryId || (categories[0]?.id || ""));
      setShortDescription("");
      setFullDescription("");
      setPrice("");
      setDiscountPrice("");
      setImage("");
      setDishType("Veg");
      setSpiceLevel("Medium");
      setPortionSize("Single");
      setServes("1 Person");
      setPreparationNotes("");
      setAvailability("Available");
      setChefSpecial(false);
      setBestSeller(false);
      setTrending(false);
      setRecommended(false);
      setNewArrival(false);
      setStatusState("Published");
      setDisplayPriority(0);

      setIngredients([]);
      setCalories("");
      setProtein("");
      setCarbs("");
      setFat("");
      setFiber("");
      setSugar("");
      setSodium("");
      setAllergens([]);
      setSelectedPairingIds([]);
    }
    setActiveTab("basic");
    setError("");
  }, [dish, isOpen, defaultCategoryId, categories]);

  if (!isOpen) return null;


  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must be under 5MB");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.post("/dishes/upload-image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImage(res.data.image_url);
    } catch (err: any) {
      alert("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const addIngredient = () => {
    if (!newIngName.trim()) return;
    setIngredients([...ingredients, { ingredient_name: newIngName.trim(), quantity: newIngQty.trim() || null }]);
    setNewIngName("");
    setNewIngQty("");
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const toggleAllergen = (item: string) => {
    if (allergens.includes(item)) {
      setAllergens(allergens.filter((a) => a !== item));
    } else {
      setAllergens([...allergens, item]);
    }
  };

  const togglePairing = (dishId: string) => {
    if (selectedPairingIds.includes(dishId)) {
      setSelectedPairingIds(selectedPairingIds.filter((id) => id !== dishId));
    } else {
      setSelectedPairingIds([...selectedPairingIds, dishId]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Dish name is required");
    if (!categoryId) return setError("Please select a category");
    if (price === "" || Number(price) < 0) return setError("Valid price is required");
    if (discountPrice !== "" && Number(discountPrice) > Number(price)) {
      return setError("Discount price cannot be higher than regular price");
    }

    setLoading(true);
    setError("");

    const payload = {
      name,
      category_id: categoryId,
      short_description: shortDescription || null,
      full_description: fullDescription || null,
      price: Number(price),
      discount_price: discountPrice !== "" ? Number(discountPrice) : null,
      image: image || null,
      dish_type: dishType,
      spice_level: spiceLevel,
      portion_size: portionSize,
      serves,
      preparation_notes: preparationNotes || null,
      availability,
      status: statusState,
      chef_special: chefSpecial,
      best_seller: bestSeller,
      trending,
      recommended,
      new_arrival: newArrival,
      display_priority: Number(displayPriority) || 0,
      ingredients: ingredients.map((i) => ({ ingredient_name: i.ingredient_name, quantity: i.quantity })),
      nutrition: {
        calories: calories !== "" ? Number(calories) : null,
        protein: protein !== "" ? Number(protein) : null,
        carbs: carbs !== "" ? Number(carbs) : null,
        fat: fat !== "" ? Number(fat) : null,
        fiber: fiber !== "" ? Number(fiber) : null,
        sugar: sugar !== "" ? Number(sugar) : null,
        sodium: sodium !== "" ? Number(sodium) : null,
        allergens,
      },
      pairing_dish_ids: selectedPairingIds,
    };

    try {
      if (dish) {
        await api.put(`/dishes/${dish.id}`, payload);
      } else {
        await api.post("/dishes", payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Failed to save dish");
    } finally {
      setLoading(false);
    }
  };

  const ALLERGEN_OPTIONS = [
    "Milk",
    "Peanuts",
    "Soy",
    "Egg",
    "Fish",
    "Shellfish",
    "Gluten",
    "Sesame",
    "Tree Nuts"
  ];


  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#141414] text-white border border-gray-800 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-bento-appear">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-800 shrink-0">
          <div>
            <h3 className="text-xl font-black">{dish ? "Edit Dish" : "Create New Dish"}</h3>
            <p className="text-xs text-gray-400">Manage dish attributes, ingredients, pricing & nutrition.</p>
          </div>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-white rounded-lg">
            <X size={20} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-800 px-5 gap-2 overflow-x-auto shrink-0 bg-black/40">
          {[
            { id: "basic", label: "1. Basic Info" },
            { id: "pricing", label: "2. Pricing & Options" },
            { id: "media", label: "3. Image & Media" },
            { id: "ingredients", label: "4. Ingredients" },
            { id: "nutrition", label: "5. Nutrition & Allergens" },
            { id: "pairings", label: "6. Recommended Pairings" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`py-3 px-3 text-xs font-bold whitespace-nowrap border-b-2 transition-all ${
                activeTab === t.id
                  ? "border-orange-500 text-orange-400 bg-white/5"
                  : "border-transparent text-gray-400 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl font-medium">
              {error}
            </div>
          )}

          {/* TAB 1: BASIC INFO */}
          {activeTab === "basic" && (
            <div className="space-y-4 animate-bento-appear">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Dish Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Paneer Butter Masala"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500 text-white"
                    required
                  >
                    <option value="" disabled>Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id} className="bg-gray-900 text-white">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">Short Tagline Description</label>
                <input
                  type="text"
                  placeholder="e.g. Creamy cottage cheese in tomato gravy with cashew butter"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">Full Description</label>
                <textarea
                  placeholder="Detailed description of taste, ingredients, and cooking process..."
                  value={fullDescription}
                  onChange={(e) => setFullDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Dietary Type</label>
                  <select
                    value={dishType}
                    onChange={(e) => setDishType(e.target.value as DishType)}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-2.5 py-2 text-xs focus:outline-none focus:border-orange-500 text-white"
                  >
                    <option value="Veg" className="bg-gray-900">🟢 Veg</option>
                    <option value="Non Veg" className="bg-gray-900">🔴 Non Veg</option>
                    <option value="Vegan" className="bg-gray-900">🌱 Vegan</option>
                    <option value="Jain" className="bg-gray-900">🥬 Jain</option>
                    <option value="Egg" className="bg-gray-900">🥚 Egg</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Spice Level</label>
                  <select
                    value={spiceLevel}
                    onChange={(e) => setSpiceLevel(e.target.value as SpiceLevel)}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-2.5 py-2 text-xs focus:outline-none focus:border-orange-500 text-white"
                  >
                    <option value="Mild" className="bg-gray-900">Mild</option>
                    <option value="Medium" className="bg-gray-900">Medium 🌶️</option>
                    <option value="Hot" className="bg-gray-900">Hot 🌶️🌶️</option>
                    <option value="Very Hot" className="bg-gray-900">Very Hot 🔥</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Portion Size</label>
                  <select
                    value={portionSize}
                    onChange={(e) => setPortionSize(e.target.value as PortionSize)}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-2.5 py-2 text-xs focus:outline-none focus:border-orange-500 text-white"
                  >
                    <option value="Single" className="bg-gray-900">Single</option>
                    <option value="Half" className="bg-gray-900">Half</option>
                    <option value="Full" className="bg-gray-900">Full</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Serves</label>
                  <select
                    value={serves}
                    onChange={(e) => setServes(e.target.value)}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-2.5 py-2 text-xs focus:outline-none focus:border-orange-500 text-white"
                  >
                    <option value="1 Person" className="bg-gray-900">1 Person</option>
                    <option value="2 People" className="bg-gray-900">2 People</option>
                    <option value="4 People" className="bg-gray-900">4 People</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRICING & OPTIONS */}
          {activeTab === "pricing" && (
            <div className="space-y-4 animate-bento-appear">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Regular Price (₹ / $) *</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="299.00"
                    value={price}
                    onChange={(e) => setPrice(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500 font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Discounted Price (Optional)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="249.00"
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500 text-orange-400 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">Availability Schedule</label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as AvailabilityType)}
                  className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500 text-white font-bold"
                >
                  <option value="Available" className="bg-gray-900">Available</option>
                  <option value="Unavailable" className="bg-gray-900">Unavailable (Out of Stock)</option>
                  <option value="Only Lunch" className="bg-gray-900">Only Lunch Hours</option>
                  <option value="Only Dinner" className="bg-gray-900">Only Dinner Hours</option>
                  <option value="Weekends Only" className="bg-gray-900">Weekends Only</option>
                </select>
              </div>

              {/* Special Badges Switches */}
              <div className="pt-3 border-t border-gray-800">
                <p className="text-xs font-bold text-gray-300 mb-3">Special Marketing Badges</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                    chefSpecial ? "bg-purple-950/40 border-purple-500 text-purple-300" : "bg-black/40 border-gray-800 text-gray-400"
                  }`}>
                    <input
                      type="checkbox"
                      checked={chefSpecial}
                      onChange={(e) => setChefSpecial(e.target.checked)}
                      className="w-4 h-4 rounded accent-purple-500"
                    />
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Sparkles size={14} className="text-purple-400" /> Chef Special
                    </span>
                  </label>

                  <label className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                    bestSeller ? "bg-amber-950/40 border-amber-500 text-amber-300" : "bg-black/40 border-gray-800 text-gray-400"
                  }`}>
                    <input
                      type="checkbox"
                      checked={bestSeller}
                      onChange={(e) => setBestSeller(e.target.checked)}
                      className="w-4 h-4 rounded accent-amber-500"
                    />
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Award size={14} className="text-amber-400" /> Best Seller
                    </span>
                  </label>

                  <label className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                    trending ? "bg-orange-950/40 border-orange-500 text-orange-300" : "bg-black/40 border-gray-800 text-gray-400"
                  }`}>
                    <input
                      type="checkbox"
                      checked={trending}
                      onChange={(e) => setTrending(e.target.checked)}
                      className="w-4 h-4 rounded accent-orange-500"
                    />
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Flame size={14} className="text-orange-400" /> Trending
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MEDIA & UPLOAD */}
          {activeTab === "media" && (
            <div className="space-y-4 animate-bento-appear">
              <div>
                <label className="block text-xs font-bold text-gray-300 mb-2">Main Dish Image Upload</label>
                
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {image ? (
                    <div className="relative w-36 h-36 rounded-2xl overflow-hidden border border-gray-700 shrink-0 bg-black shadow-md">
                      <DishMedia src={image} alt="Dish Media Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImage("")}
                        className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 shadow-md z-10"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <div className="w-36 h-36 bg-black/60 border-2 border-dashed border-gray-700 rounded-2xl flex flex-col items-center justify-center text-gray-500 shrink-0">
                      <Upload size={24} className="mb-1" />
                      <span className="text-[10px]">No Photo / Video</span>
                    </div>
                  )}

                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold text-xs rounded-xl cursor-pointer shadow-md hover:scale-105 transition-transform">
                      {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                      <span>Upload Photo / Video Clip</span>
                      <input type="file" accept="image/*,video/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                    <p className="text-[11px] text-gray-400">Supported formats: JPG, PNG, WEBP, MP4, MOV, WEBM clips.</p>

                    <div className="pt-2">
                      <label className="block text-[11px] font-bold text-gray-400 mb-1">Or paste Direct Image URL:</label>
                      <input
                        type="text"
                        placeholder="https://..."
                        value={image}
                        onChange={(e) => setImage(e.target.value)}
                        className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: INGREDIENTS */}
          {activeTab === "ingredients" && (
            <div className="space-y-4 animate-bento-appear">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-gray-300">Dish Ingredients List (Used by AI Food Assistant)</p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ingredient (e.g. Cottage Cheese)"
                  value={newIngName}
                  onChange={(e) => setNewIngName(e.target.value)}
                  className="flex-1 bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  placeholder="Qty (e.g. 200g)"
                  value={newIngQty}
                  onChange={(e) => setNewIngQty(e.target.value)}
                  className="w-32 bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  onClick={addIngredient}
                  className="px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                >
                  <Plus size={14} /> Add
                </button>
              </div>

              <div className="space-y-2 pt-2">
                {ingredients.length > 0 ? (
                  ingredients.map((ing, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 bg-black/40 border border-gray-800 rounded-xl">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-orange-400" />
                        <span className="text-xs font-bold text-white">{ing.ingredient_name}</span>
                        {ing.quantity && <span className="text-[10px] text-gray-400">({ing.quantity})</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeIngredient(idx)}
                        className="text-red-400 hover:text-red-300 p-1"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-500 italic text-center py-4">No ingredients added yet.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: NUTRITION & ALLERGENS */}
          {activeTab === "nutrition" && (
            <div className="space-y-4 animate-bento-appear">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    placeholder="350"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Protein (g)</label>
                  <input
                    type="number"
                    placeholder="18"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    placeholder="25"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Fat (g)</label>
                  <input
                    type="number"
                    placeholder="12"
                    value={fat}
                    onChange={(e) => setFat(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-800">
                <label className="block text-xs font-bold text-gray-300 mb-2">Allergens Warning Checkbox</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ALLERGEN_OPTIONS.map((item) => {
                    const checked = allergens.includes(item);
                    return (
                      <label
                        key={item}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                          checked ? "bg-red-950/40 border-red-500 text-red-300 font-bold" : "bg-black/40 border-gray-800 text-gray-400"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAllergen(item)}
                          className="w-3.5 h-3.5 rounded accent-red-500"
                        />
                        <span>{item}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: RECOMMENDED PAIRINGS */}
          {activeTab === "pairings" && (
            <div className="space-y-4 animate-bento-appear">
              <p className="text-xs font-bold text-gray-300 mb-2">Frequently Ordered Together (Used for AI Recommendations)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto">
                {allDishes
                  .filter((d) => d.id !== dish?.id)
                  .map((otherDish) => {
                    const isSelected = selectedPairingIds.includes(otherDish.id);
                    return (
                      <div
                        key={otherDish.id}
                        onClick={() => togglePairing(otherDish.id)}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          isSelected ? "bg-orange-950/40 border-orange-500 text-white font-bold" : "bg-black/40 border-gray-800 text-gray-400 hover:border-gray-700"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-lg">{otherDish.dish_type === "Veg" ? "🟢" : "🔴"}</span>
                          <div>
                            <p className="text-xs font-bold">{otherDish.name}</p>
                            <p className="text-[10px] text-gray-400">₹{otherDish.price}</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="w-4 h-4 rounded accent-orange-500 pointer-events-none"
                        />
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

        </form>

        {/* Modal Footer */}
        <div className="p-4 border-t border-gray-800 flex justify-between items-center bg-black/60 shrink-0">
          <div className="text-xs text-gray-400">
            {activeTab === "basic" && "Step 1 of 6"}
            {activeTab === "pricing" && "Step 2 of 6"}
            {activeTab === "media" && "Step 3 of 6"}
            {activeTab === "ingredients" && "Step 4 of 6"}
            {activeTab === "nutrition" && "Step 5 of 6"}
            {activeTab === "pairings" && "Step 6 of 6"}
          </div>
          
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-800 text-gray-300 hover:text-white rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="px-5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              {loading && <Loader2 size={14} className="animate-spin" />}
              {dish ? "Save Dish Changes" : "Create Dish"}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
