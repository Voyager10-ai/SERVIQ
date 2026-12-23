"use client";

import { useState } from "react";
import { X, EyeOff, Eye, Trash2, FolderInput, Clock, Download, Layers } from "lucide-react";
import { Category } from "@/types";
import { useTheme } from "@/context/theme-context";

interface BulkActionsBarProps {
  selectedDishIds: string[];
  categories: Category[];
  onClearSelection: () => void;
  onBulkHide: () => void;
  onBulkPublish: () => void;
  onBulkDelete: () => void;
  onBulkMoveCategory: (targetCategoryId: string) => void;
  onBulkChangeAvailability: (availability: string) => void;
  onExport: (format: "csv" | "json") => void;
}

export function BulkActionsBar({
  selectedDishIds,
  categories,
  onClearSelection,
  onBulkHide,
  onBulkPublish,
  onBulkDelete,
  onBulkMoveCategory,
  onBulkChangeAvailability,
  onExport,
}: BulkActionsBarProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const [showAvailMenu, setShowAvailMenu] = useState(false);

  if (selectedDishIds.length === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-bento-appear">
      <div className={`flex flex-wrap items-center gap-3 px-6 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-md transition-colors ${
        isDark ? "bg-[#1c1c1e]/95 border-orange-500/30 text-white" : "bg-gray-900/95 border-orange-500/30 text-white"
      }`}>
        {/* Count Badge */}
        <div className="flex items-center gap-2 pr-3 border-r border-gray-700">
          <span className="bg-gradient-to-r from-orange-500 to-amber-500 text-white font-extrabold text-xs px-2.5 py-1 rounded-full shadow-md">
            {selectedDishIds.length}
          </span>
          <span className="text-xs font-bold text-gray-200">Selected</span>
          <button
            onClick={onClearSelection}
            className="p-1 text-gray-400 hover:text-white rounded-lg transition-colors ml-1"
            title="Clear selection"
          >
            <X size={14} />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Hide */}
          <button
            onClick={onBulkHide}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-gray-200 transition-colors"
          >
            <EyeOff size={14} /> Hide
          </button>

          {/* Publish */}
          <button
            onClick={onBulkPublish}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 transition-colors"
          >
            <Eye size={14} /> Publish
          </button>

          {/* Move Category */}
          <div className="relative">
            <button
              onClick={() => {
                setShowCategoryMenu(!showCategoryMenu);
                setShowAvailMenu(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 transition-colors"
            >
              <FolderInput size={14} /> Move Category
            </button>
            {showCategoryMenu && (
              <div className="absolute bottom-full mb-2 left-0 w-48 bg-[#141414] border border-gray-800 rounded-2xl shadow-xl py-2 z-50 max-h-48 overflow-y-auto">
                <p className="px-3 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Select Category</p>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      onBulkMoveCategory(cat.id);
                      setShowCategoryMenu(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-orange-500/20 hover:text-orange-400 transition-colors"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Change Availability */}
          <div className="relative">
            <button
              onClick={() => {
                setShowAvailMenu(!showAvailMenu);
                setShowCategoryMenu(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 transition-colors"
            >
              <Clock size={14} /> Availability
            </button>
            {showAvailMenu && (
              <div className="absolute bottom-full mb-2 left-0 w-48 bg-[#141414] border border-gray-800 rounded-2xl shadow-xl py-2 z-50">
                <p className="px-3 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Select Status</p>
                {["Available", "Out of Stock", "Lunch Only", "Dinner Only", "Weekends Only"].map((avail) => (
                  <button
                    key={avail}
                    onClick={() => {
                      onBulkChangeAvailability(avail);
                      setShowAvailMenu(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-blue-500/20 hover:text-blue-400 transition-colors"
                  >
                    {avail}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Export CSV / JSON */}
          <button
            onClick={() => onExport("csv")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 transition-colors"
          >
            <Download size={14} /> Export CSV
          </button>

          {/* Delete */}
          <button
            onClick={onBulkDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 transition-colors"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}
