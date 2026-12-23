"use client";

import { useEffect, useState } from "react";
import { X, Loader2, Image as ImageIcon } from "lucide-react";
import { Category } from "@/types";
import api from "@/lib/api";

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: Category | null;
  onSuccess: () => void;
}

export function CategoryModal({ isOpen, onClose, category, onSuccess }: CategoryModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (category) {
      setName(category.name || "");
      setDescription(category.description || "");
      setImage(category.image || "");
      setDisplayOrder(category.display_order || 0);
      setIsActive(category.is_active ?? true);
    } else {
      setName("");
      setDescription("");
      setImage("");
      setDisplayOrder(0);
      setIsActive(true);
    }
    setError("");
  }, [category, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Category name is required");
      return;
    }
    setLoading(true);
    setError("");

    try {
      if (category) {
        await api.put(`/categories/${category.id}`, {
          name,
          description: description || null,
          image: image || null,
          display_order: displayOrder,
          is_active: isActive,
        });
      } else {
        await api.post("/categories", {
          name,
          description: description || null,
          image: image || null,
          display_order: displayOrder,
          is_active: isActive,
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Failed to save category");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#141414] text-white border border-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-bento-appear">
        <div className="flex items-center justify-between p-5 border-b border-gray-800">
          <h3 className="text-lg font-bold">{category ? "Edit Category" : "Add New Category"}</h3>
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
            <label className="block text-xs font-bold text-gray-300 mb-1">Category Name *</label>
            <input
              type="text"
              placeholder="e.g. Starters, Main Course, Drinks"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1">Description (Optional)</label>
            <textarea
              placeholder="Short description for this menu section..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1">Category Icon / Image URL</label>
            <input
              type="text"
              placeholder="https://..."
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-bold text-gray-300 mb-1">Display Order</label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 0)}
                className="w-full bg-black/60 border border-gray-800 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>
            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded accent-orange-500"
                />
                <span>Visible / Active</span>
              </label>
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
              {category ? "Save Changes" : "Create Category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
