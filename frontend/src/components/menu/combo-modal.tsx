"use client";

import { useEffect, useState } from "react";
import { X, Loader2, Plus, Trash2 } from "lucide-react";
import { Combo, Dish, ComboItem } from "@/types";
import api from "@/lib/api";

interface ComboModalProps {
  isOpen: boolean;
  onClose: () => void;
  combo?: Combo | null;
  dishes: Dish[];
  onSuccess: () => void;
}

export function ComboModal({ isOpen, onClose, combo, dishes, onSuccess }: ComboModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState<number | "">("");
  const [image, setImage] = useState("");
  const [isActive, setIsActive] = useState(true);
  
  const [selectedItems, setSelectedItems] = useState<{ dish_id: string; quantity: number }[]>([]);
  const [selectedDishId, setSelectedDishId] = useState("");
  const [selectedQty, setSelectedQty] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (combo) {
      setName(combo.name || "");
      setDescription(combo.description || "");
      setPrice(combo.price);
      setImage(combo.image || "");
      setIsActive(combo.is_active ?? true);
      setSelectedItems(combo.items ? combo.items.map((i) => ({ dish_id: i.dish_id, quantity: i.quantity })) : []);
    } else {
      setName("");
      setDescription("");
      setPrice("");
      setImage("");
      setIsActive(true);
      setSelectedItems([]);
    }
    setError("");
  }, [combo, isOpen]);

  if (!isOpen) return null;

  const addItemToCombo = () => {
    if (!selectedDishId) return;
    const existing = selectedItems.find((i) => i.dish_id === selectedDishId);
    if (existing) {
      setSelectedItems(selectedItems.map((i) => i.dish_id === selectedDishId ? { ...i, quantity: i.quantity + selectedQty } : i));
    } else {
      setSelectedItems([...selectedItems, { dish_id: selectedDishId, quantity: selectedQty }]);
    }
    setSelectedDishId("");
    setSelectedQty(1);
  };

  const removeItemFromCombo = (dishId: string) => {
    setSelectedItems(selectedItems.filter((i) => i.dish_id !== dishId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Combo name is required");
    if (price === "" || Number(price) < 0) return setError("Valid combo price is required");
    if (selectedItems.length === 0) return setError("Please add at least 1 dish item to this combo");

    setLoading(true);
    setError("");

    try {
      const payload = {
        name,
        description: description || null,
        price: Number(price),
        image: image || null,
        is_active: isActive,
        items: selectedItems,
      };

      if (combo) {
        await api.put(`/combos/${combo.id}`, payload);
      } else {
        await api.post("/combos", payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Failed to save combo");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#141414] text-white border border-gray-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-bento-appear">
        <div className="flex items-center justify-between p-5 border-b border-gray-800">
          <h3 className="text-lg font-bold">{combo ? "Edit Combo Package" : "Create New Combo"}</h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-white rounded-lg">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1">Combo Package Name *</label>
            <input
              type="text"
              placeholder="e.g. Family Feast Combo (2 Pizza + 2 Drinks)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1">Combo Special Price (₹ / $) *</label>
              <input
                type="number"
                step="0.01"
                placeholder="999.00"
                value={price}
                onChange={(e) => setPrice(e.target.value === "" ? "" : parseFloat(e.target.value))}
                className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500 font-bold"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1">Combo Image URL</label>
              <input
                type="text"
                placeholder="https://..."
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1">Combo Description</label>
            <textarea
              placeholder="Package details and items included..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          {/* Select Combo Items */}
          <div className="pt-2 border-t border-gray-800">
            <label className="block text-xs font-bold text-gray-300 mb-2">Include Dishes in Combo Package</label>
            
            <div className="flex gap-2 mb-3">
              <select
                value={selectedDishId}
                onChange={(e) => setSelectedDishId(e.target.value)}
                className="flex-1 bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500 text-white"
              >
                <option value="" disabled>Select Dish to Add</option>
                {dishes.map((d) => (
                  <option key={d.id} value={d.id} className="bg-gray-900 text-white">
                    {d.name} (₹{d.price})
                  </option>
                ))}
              </select>
              
              <input
                type="number"
                min="1"
                value={selectedQty}
                onChange={(e) => setSelectedQty(parseInt(e.target.value) || 1)}
                className="w-20 bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-orange-500"
              />

              <button
                type="button"
                onClick={addItemToCombo}
                className="px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <Plus size={14} /> Add
              </button>
            </div>

            <div className="space-y-2 max-h-36 overflow-y-auto">
              {selectedItems.map((item) => {
                const dishObj = dishes.find((d) => d.id === item.dish_id);
                return (
                  <div key={item.dish_id} className="flex items-center justify-between p-2.5 bg-black/40 border border-gray-800 rounded-xl">
                    <span className="text-xs font-bold text-white">
                      {dishObj?.name || "Dish"} × {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItemFromCombo(item.dish_id)}
                      className="text-red-400 hover:text-red-300 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-800 text-gray-300 hover:text-white rounded-xl text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              {loading && <Loader2 size={14} className="animate-spin" />}
              {combo ? "Save Combo" : "Create Combo Package"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
