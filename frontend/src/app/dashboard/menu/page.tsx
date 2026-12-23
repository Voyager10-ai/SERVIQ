"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Loader2,
  LayoutGrid,
  List as ListIcon,
  Copy,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
  Award,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Package,
  Layers,
  ArrowUp,
  ArrowDown,
  Smartphone,
  CheckSquare,
  Square,
  UtensilsCrossed,
  ChevronUp,
  ChevronDown
} from "lucide-react";
import api from "@/lib/api";
import { Category, Dish, Combo } from "@/types";
import { MenuStats } from "@/components/menu/menu-stats";
import { CategoryModal } from "@/components/menu/category-modal";
import { DishModal } from "@/components/menu/dish-modal";
import { ComboModal } from "@/components/menu/combo-modal";
import { CustomerMenuPreview } from "@/components/menu/customer-menu-preview";
import { BulkActionsBar } from "@/components/menu/bulk-actions-bar";
import { DishMedia } from "@/components/menu/dish-media";
import { useTheme } from "@/context/theme-context";

function MenuContent() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const searchParams = useSearchParams();

  // Data States
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [combos, setCombos] = useState<Combo[]>([]);
  const [loading, setLoading] = useState(true);

  // Tab & View States
  const [activeTab, setActiveTab] = useState<"cms" | "combos" | "preview">("cms");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showOverview, setShowOverview] = useState(true);


  // Bulk Action Selection State
  const [selectedDishIds, setSelectedDishIds] = useState<string[]>([]);

  // Search & Filters
  const [search, setSearch] = useState("");
  const [dishTypeFilter, setDishTypeFilter] = useState<string>("");
  const [availFilter, setAvailFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [badgeFilter, setBadgeFilter] = useState<string>("");

  // Modals
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [isDishModalOpen, setIsDishModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);

  const [isComboModalOpen, setIsComboModalOpen] = useState(false);
  const [editingCombo, setEditingCombo] = useState<Combo | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  // Sync Tab with URL Query Parameter
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab === "categories" || tab === "dishes") {
      setActiveTab("cms");
    } else if (tab === "combos") {
      setActiveTab("combos");
    } else if (tab === "preview") {
      setActiveTab("preview");
    }
  }, [searchParams]);

  const fetchData = async () => {
    try {
      const [catsRes, dishesRes, combosRes] = await Promise.all([
        api.get<Category[]>("/categories"),
        api.get<Dish[]>("/dishes"),
        api.get<Combo[]>("/combos"),
      ]);
      setCategories(catsRes.data);
      setDishes(dishesRes.data);
      setCombos(combosRes.data);
    } catch (error) {
      console.error("Failed to load menu data", error);
    } finally {
      setLoading(false);
    }
  };

  // Filtered Dishes across multiple parameters (Name, Category, Ingredients, Price, Badges, Status)
  const filteredDishes = dishes.filter((d) => {
    if (selectedCategory && d.category_id !== selectedCategory) return false;
    if (dishTypeFilter && d.dish_type !== dishTypeFilter) return false;
    if (availFilter && d.availability !== availFilter) return false;
    if (statusFilter && d.status !== statusFilter) return false;
    if (badgeFilter === "chef_special" && !d.chef_special) return false;
    if (badgeFilter === "best_seller" && !d.best_seller) return false;
    if (badgeFilter === "trending" && !d.trending) return false;
    if (badgeFilter === "recommended" && !d.recommended) return false;
    if (badgeFilter === "new_arrival" && !d.new_arrival) return false;
    if (search) {
      const q = search.toLowerCase();
      const nameMatch = d.name.toLowerCase().includes(q);
      const shortDescMatch = (d.short_description || "").toLowerCase().includes(q);
      const fullDescMatch = (d.full_description || "").toLowerCase().includes(q);
      const ingMatch = d.ingredients?.some((ing) => ing.ingredient_name.toLowerCase().includes(q));
      const catMatch = categories.find((c) => c.id === d.category_id)?.name.toLowerCase().includes(q);
      if (!nameMatch && !shortDescMatch && !fullDescMatch && !ingMatch && !catMatch) {
        return false;
      }
    }
    return true;
  });

  // Toggle single dish selection for bulk actions
  const toggleSelectDish = (dishId: string) => {
    if (selectedDishIds.includes(dishId)) {
      setSelectedDishIds(selectedDishIds.filter((id) => id !== dishId));
    } else {
      setSelectedDishIds([...selectedDishIds, dishId]);
    }
  };

  // Select all / deselect all
  const toggleSelectAll = () => {
    if (selectedDishIds.length === filteredDishes.length) {
      setSelectedDishIds([]);
    } else {
      setSelectedDishIds(filteredDishes.map((d) => d.id));
    }
  };

  // Category Deletion Protection (PRD Rule: Deleting a category should NOT delete dishes)
  const handleDeleteCategory = async (cat: Category) => {
    const dishCount = dishes.filter((d) => d.category_id === cat.id).length;
    if (dishCount > 0) {
      alert(`Cannot delete category "${cat.name}" because it contains ${dishCount} dish(es).\n\nPlease move or reassign the dishes to another category first.`);
      return;
    }

    if (!confirm(`Are you sure you want to delete category "${cat.name}"?`)) return;

    try {
      await api.delete(`/categories/${cat.id}`);
      setCategories(categories.filter((c) => c.id !== cat.id));
      if (selectedCategory === cat.id) setSelectedCategory(null);
    } catch (err: any) {
      alert(err?.response?.data?.detail || "Failed to delete category");
    }
  };

  // Reorder Category Up/Down
  const handleReorderCategory = async (catId: string, direction: "up" | "down") => {
    const index = categories.findIndex((c) => c.id === catId);
    if (index === -1) return;
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === categories.length - 1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    const updated = [...categories];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;

    const reorderPayload = {
      items: updated.map((c, idx) => ({ id: c.id, display_order: idx })),
    };

    setCategories(updated);
    try {
      await api.patch("/categories/reorder", reorderPayload);
    } catch (err) {
      console.error("Failed to reorder categories", err);
      fetchData();
    }
  };

  // Single Dish Handlers
  const handleToggleAvailability = async (dish: Dish) => {
    const nextAvail = dish.availability === "Available" ? "Out of Stock" : "Available";
    try {
      await api.patch(`/dishes/${dish.id}/availability`, { availability: nextAvail });
      setDishes(dishes.map((d) => (d.id === dish.id ? { ...d, availability: nextAvail } : d)));
    } catch (err) {
      alert("Failed to update availability");
    }
  };

  const handleDuplicateDish = async (dishId: string) => {
    try {
      const res = await api.post(`/dishes/${dishId}/duplicate`);
      setDishes([...dishes, res.data]);
    } catch (err) {
      alert("Failed to duplicate dish");
    }
  };

  const handleDeleteDish = async (dishId: string) => {
    if (!confirm("Are you sure you want to delete this dish?")) return;
    try {
      await api.delete(`/dishes/${dishId}`);
      setDishes(dishes.filter((d) => d.id !== dishId));
      setSelectedDishIds(selectedDishIds.filter((id) => id !== dishId));
    } catch (err) {
      alert("Failed to delete dish");
    }
  };

  const handleDeleteCombo = async (comboId: string) => {
    if (!confirm("Are you sure you want to delete this combo?")) return;
    try {
      await api.delete(`/combos/${comboId}`);
      setCombos(combos.filter((c) => c.id !== comboId));
    } catch (err) {
      alert("Failed to delete combo");
    }
  };

  // Bulk Actions
  const handleBulkAction = async (action: string, extraData?: any) => {
    if (selectedDishIds.length === 0) return;

    if (action === "delete" && !confirm(`Are you sure you want to delete ${selectedDishIds.length} selected dish(es)?`)) {
      return;
    }

    try {
      const payload: any = {
        action,
        dish_ids: selectedDishIds,
        ...extraData,
      };
      await api.post("/dishes/bulk-action", payload);
      await fetchData();
      setSelectedDishIds([]);
    } catch (err: any) {
      alert(err?.response?.data?.detail || "Bulk action failed");
    }
  };

  // CSV/JSON Export Handler
  const handleExport = (format: "csv" | "json") => {
    const dishesToExport = dishes.filter((d) => selectedDishIds.length === 0 || selectedDishIds.includes(d.id));

    if (format === "csv") {
      const headers = ["ID", "Name", "Category", "Selling Price", "Discount Price", "Dish Type", "Availability", "Status"];
      const rows = dishesToExport.map((d) => {
        const catName = categories.find((c) => c.id === d.category_id)?.name || "";
        return [
          d.id,
          `"${d.name.replace(/"/g, '""')}"`,
          `"${catName.replace(/"/g, '""')}"`,
          d.price,
          d.discount_price || "",
          d.dish_type,
          d.availability,
          d.status || "Published",
        ].join(",");
      });
      const csvContent = [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `serviq_menu_export_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const jsonContent = JSON.stringify(dishesToExport, null, 2);
      const blob = new Blob([jsonContent], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `serviq_menu_export_${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-3 min-h-[400px]">
        <Loader2 size={36} className="animate-spin text-orange-500" />
        <p className="text-sm font-bold text-gray-400">Loading Restaurant Menu CMS...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full space-y-4 pt-1 pb-10 overflow-y-auto">
      
      {/* Top Header & Main Navigation Tabs */}
      <div className={`border rounded-[2rem] p-5 shadow-sm transition-colors duration-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
        isDark ? "bg-[#141414] border-gray-800 text-white" : "bg-[#fef3c7] border-amber-200/80 text-gray-900"
      }`}>
        <div>
          <h1 className="text-2xl font-black tracking-tight mb-1">Restaurant Menu Management System</h1>
          <p className="text-xs font-bold opacity-75">Phase 3 CMS • Live source for QR Menu, AI Assistant, KDS & Billing.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Toggle Upper Overview Stats */}
          <button
            onClick={() => setShowOverview(!showOverview)}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 border ${
              !showOverview
                ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                : isDark
                ? "bg-black/40 text-gray-300 border-gray-800 hover:text-white"
                : "bg-white/60 text-gray-700 border-gray-300 hover:bg-white"
            }`}
            title={showOverview ? "Collapse upper stats banner" : "Expand upper stats banner"}
          >
            {showOverview ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            <span>{showOverview ? "Hide Stats" : "Show Stats"}</span>
          </button>

          {/* Main Module Tabs */}
          <div className="flex bg-black/20 p-1 rounded-2xl border border-black/10">
            <button
              onClick={() => setActiveTab("cms")}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                activeTab === "cms"
                  ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md scale-[1.02]"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <UtensilsCrossed size={14} /> Menu CMS
            </button>
            <button
              onClick={() => setActiveTab("combos")}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                activeTab === "combos"
                  ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md scale-[1.02]"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Package size={14} /> Combos ({combos.length})
            </button>
            <button
              onClick={() => setActiveTab("preview")}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                activeTab === "preview"
                  ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md scale-[1.02]"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Smartphone size={14} /> Customer Preview
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Stats Metrics Component (8 cards) */}
      {showOverview && (
        <MenuStats categories={categories} dishes={dishes} combos={combos} />
      )}

      {/* TAB 1: MENU CMS */}
      {activeTab === "cms" && (
        <div className="flex flex-col lg:flex-row gap-4 items-start">
          
          {/* CATEGORIES SIDEBAR */}
          <div className={`w-full lg:w-72 border rounded-[2rem] p-4 shadow-sm shrink-0 flex flex-col lg:sticky lg:top-4 max-h-[85vh] ${
            isDark ? "bg-[#141414] border-gray-800 text-white" : "bg-white border-gray-100"
          }`}>

            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                <Layers size={16} className="text-orange-500" /> Categories ({categories.length})
              </h3>
              <button
                onClick={() => {
                  setEditingCategory(null);
                  setIsCategoryModalOpen(true);
                }}
                className="p-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-transform hover:scale-105"
              >
                <Plus size={14} /> Add
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 no-scrollbar">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  selectedCategory === null
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md"
                    : isDark
                    ? "bg-black/40 text-gray-300 hover:bg-white/5"
                    : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                }`}
              >
                <span>All Categories</span>
                <span className="text-[10px] bg-black/20 px-2 py-0.5 rounded-full">{dishes.length}</span>
              </button>

              {categories.map((c, idx) => {
                const isSelected = selectedCategory === c.id;
                const catDishCount = dishes.filter((d) => d.category_id === c.id).length;
                return (
                  <div
                    key={c.id}
                    className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md"
                        : isDark
                        ? "bg-black/40 text-gray-300 hover:bg-white/5"
                        : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <button
                      onClick={() => setSelectedCategory(c.id)}
                      className="flex-1 text-left truncate flex items-center gap-2"
                    >
                      <span className="truncate">{c.name}</span>
                      <span className="text-[10px] bg-black/20 px-1.5 py-0.5 rounded-full text-gray-300">
                        {catDishCount}
                      </span>
                    </button>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {/* Reorder Buttons */}
                      <button
                        onClick={() => handleReorderCategory(c.id, "up")}
                        disabled={idx === 0}
                        className="p-1 hover:text-orange-400 disabled:opacity-30 text-gray-400"
                        title="Move Up"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        onClick={() => handleReorderCategory(c.id, "down")}
                        disabled={idx === categories.length - 1}
                        className="p-1 hover:text-orange-400 disabled:opacity-30 text-gray-400"
                        title="Move Down"
                      >
                        <ArrowDown size={12} />
                      </button>
                      
                      <button
                        onClick={() => {
                          setEditingCategory(c);
                          setIsCategoryModalOpen(true);
                        }}
                        className="p-1 hover:text-white text-gray-400"
                        title="Edit Category"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(c)}
                        className="p-1 hover:text-red-400 text-gray-400"
                        title="Delete Category"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* DISHES LIST & GRID CANVAS */}
          <div className={`flex-1 border rounded-[2rem] p-5 shadow-sm flex flex-col ${
            isDark ? "bg-[#141414] border-gray-800 text-white" : "bg-white border-gray-100"
          }`}>
            
            {/* Toolbar: Search, Filters, View Toggles & Add Dish */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-4 pb-4 border-b border-gray-800/40">
              
              {/* Search input */}
              <div className={`flex items-center h-10 px-3 rounded-xl w-full max-w-xs border shadow-sm ${
                isDark ? "bg-black/60 border-gray-800" : "bg-gray-50 border-gray-200"
              }`}>
                <Search size={16} className="text-gray-400 mr-2" />
                <input
                  type="text"
                  placeholder="Search dish, category, ingredient..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-transparent border-none outline-none text-xs w-full font-medium"
                />
              </div>

              {/* Filter Selectors */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Dietary Filter */}
                <select
                  value={dishTypeFilter}
                  onChange={(e) => setDishTypeFilter(e.target.value)}
                  className={`h-10 px-3 rounded-xl border text-xs font-bold outline-none ${
                    isDark ? "bg-black/60 border-gray-800 text-gray-200" : "bg-gray-50 border-gray-200 text-gray-800"
                  }`}
                >
                  <option value="">All Dietary</option>
                  <option value="Veg">🟢 Veg</option>
                  <option value="Non Veg">🔴 Non Veg</option>
                  <option value="Vegan">🌱 Vegan</option>
                  <option value="Jain">🥬 Jain</option>
                  <option value="Egg">🥚 Egg</option>
                </select>

                {/* Availability Filter */}
                <select
                  value={availFilter}
                  onChange={(e) => setAvailFilter(e.target.value)}
                  className={`h-10 px-3 rounded-xl border text-xs font-bold outline-none ${
                    isDark ? "bg-black/60 border-gray-800 text-gray-200" : "bg-gray-50 border-gray-200 text-gray-800"
                  }`}
                >
                  <option value="">All Availability</option>
                  <option value="Available">Available</option>
                  <option value="Out of Stock">Out of Stock</option>
                  <option value="Lunch Only">Lunch Only</option>
                  <option value="Dinner Only">Dinner Only</option>
                  <option value="Weekends Only">Weekends Only</option>
                </select>

                {/* Status Filter (Draft, Published, Hidden) */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={`h-10 px-3 rounded-xl border text-xs font-bold outline-none ${
                    isDark ? "bg-black/60 border-gray-800 text-gray-200" : "bg-gray-50 border-gray-200 text-gray-800"
                  }`}
                >
                  <option value="">All Statuses</option>
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                  <option value="Hidden">Hidden</option>
                </select>

                {/* Badge/Special Filter */}
                <select
                  value={badgeFilter}
                  onChange={(e) => setBadgeFilter(e.target.value)}
                  className={`h-10 px-3 rounded-xl border text-xs font-bold outline-none ${
                    isDark ? "bg-black/60 border-gray-800 text-gray-200" : "bg-gray-50 border-gray-200 text-gray-800"
                  }`}
                >
                  <option value="">All Tags</option>
                  <option value="chef_special">✨ Chef Special</option>
                  <option value="best_seller">🏆 Best Seller</option>
                  <option value="trending">🔥 Trending</option>
                  <option value="recommended">⭐ Recommended</option>
                  <option value="new_arrival">🆕 New Arrival</option>
                </select>

                {/* Grid / Table View Toggle */}
                <div className={`flex border p-1 rounded-xl ${isDark ? "bg-black/60 border-gray-800" : "bg-gray-100 border-gray-200"}`}>
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded-lg text-xs transition-all ${
                      viewMode === "grid" ? "bg-orange-500 text-white shadow-sm" : "text-gray-400 hover:text-white"
                    }`}
                    title="Grid View"
                  >
                    <LayoutGrid size={16} />
                  </button>
                  <button
                    onClick={() => setViewMode("table")}
                    className={`p-1.5 rounded-lg text-xs transition-all ${
                      viewMode === "table" ? "bg-orange-500 text-white shadow-sm" : "text-gray-400 hover:text-white"
                    }`}
                    title="Table View"
                  >
                    <ListIcon size={16} />
                  </button>
                </div>

                <button
                  onClick={() => {
                    setEditingDish(null);
                    setIsDishModalOpen(true);
                  }}
                  className="h-10 px-4 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-md transition-transform hover:scale-105"
                >
                  <Plus size={16} /> Add Dish
                </button>
              </div>
            </div>

            {/* Select All Checkbox Header */}
            {filteredDishes.length > 0 && (
              <div className="flex items-center justify-between px-2 mb-3 text-xs font-bold text-gray-400">
                <button
                  onClick={toggleSelectAll}
                  className="flex items-center gap-2 hover:text-white transition-colors"
                >
                  {selectedDishIds.length === filteredDishes.length && filteredDishes.length > 0 ? (
                    <CheckSquare size={16} className="text-orange-500" />
                  ) : (
                    <Square size={16} />
                  )}
                  <span>Select All ({filteredDishes.length} dishes)</span>
                </button>
                {selectedDishIds.length > 0 && (
                  <span className="text-orange-400 font-extrabold">
                    {selectedDishIds.length} item(s) selected
                  </span>
                )}
              </div>
            )}

            {/* DISHES CONTENT AREA */}
            <div className="flex-1 overflow-y-auto pr-1">
              {filteredDishes.length > 0 ? (
                viewMode === "grid" ? (
                  /* CARD GRID VIEW */
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredDishes.map((dish) => {
                      const isSelected = selectedDishIds.includes(dish.id);
                      return (
                        <div
                          key={dish.id}
                          className={`rounded-2xl border p-4 shadow-sm flex flex-col justify-between transition-all relative ${
                            isSelected
                              ? "border-orange-500 ring-2 ring-orange-500/20 bg-orange-500/5"
                              : isDark
                              ? "bg-black/50 border-gray-800/80 hover:border-gray-700"
                              : "bg-gray-50/80 border-gray-200/80 hover:border-amber-300"
                          }`}
                        >
                          <div>
                            {/* Dish Checkbox & Image */}
                            <div className="relative h-44 rounded-xl overflow-hidden mb-3 bg-black border border-gray-800">
                              <DishMedia src={dish.image} alt={dish.name} className="w-full h-full object-cover" />

                              {/* Selection Checkbox */}
                              <button
                                onClick={() => toggleSelectDish(dish.id)}
                                className="absolute top-2 left-2 p-1.5 rounded-lg bg-black/70 backdrop-blur-md text-white border border-white/20 z-10"
                              >
                                {isSelected ? (
                                  <CheckSquare size={16} className="text-orange-500" />
                                ) : (
                                  <Square size={16} />
                                )}
                              </button>

                              {/* Dietary badge */}
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/70 backdrop-blur-md text-white border border-white/10">
                                {dish.dish_type === "Veg" ? "🟢 Veg" : dish.dish_type === "Non Veg" ? "🔴 Non-Veg" : dish.dish_type}
                              </span>

                              {/* Marketing & Status Badges */}
                              <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                                {dish.status === "Draft" && (
                                  <span className="bg-yellow-900/90 text-yellow-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-yellow-500/40 backdrop-blur-md">
                                    Draft
                                  </span>
                                )}
                                {dish.status === "Hidden" && (
                                  <span className="bg-gray-900/90 text-gray-300 text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-gray-700/40 backdrop-blur-md">
                                    Hidden
                                  </span>
                                )}
                                {dish.chef_special && (
                                  <span className="bg-purple-900/90 text-purple-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-purple-500/40 backdrop-blur-md flex items-center gap-1">
                                    <Sparkles size={10} /> Special
                                  </span>
                                )}
                                {dish.best_seller && (
                                  <span className="bg-amber-900/90 text-amber-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-amber-500/40 backdrop-blur-md flex items-center gap-1">
                                    <Award size={10} /> Best Seller
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h4 className="font-extrabold text-sm truncate">{dish.name}</h4>
                              <div className="text-right">
                                <span className="font-black text-sm text-orange-500">₹{dish.price}</span>
                                {dish.discount_price && (
                                  <p className="text-[10px] text-gray-500 line-through">₹{dish.discount_price}</p>
                                )}
                              </div>
                            </div>

                            <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                              {dish.short_description || dish.full_description || "No description provided."}
                            </p>
                          </div>

                          {/* Dish Card Footer & Actions */}
                          <div className="pt-3 border-t border-gray-800/40 flex items-center justify-between">
                            <button
                              onClick={() => handleToggleAvailability(dish)}
                              className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border transition-all ${
                                dish.availability === "Available"
                                  ? "bg-green-500/10 text-green-400 border-green-500/30"
                                  : "bg-red-500/10 text-red-400 border-red-500/30"
                              }`}
                            >
                              {dish.availability}
                            </button>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleDuplicateDish(dish.id)}
                                className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white"
                                title="Duplicate Dish"
                              >
                                <Copy size={14} />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingDish(dish);
                                  setIsDishModalOpen(true);
                                }}
                                className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white"
                                title="Edit Dish"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                onClick={() => handleDeleteDish(dish.id)}
                                className="p-1.5 hover:bg-red-500/10 rounded-lg text-gray-400 hover:text-red-400"
                                title="Delete Dish"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* DETAILED TABLE VIEW */
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className={`border-b pb-2 ${isDark ? "text-gray-400 border-gray-800" : "text-gray-600 border-gray-200"}`}>
                          <th className="pb-2 w-8">
                            <button onClick={toggleSelectAll}>
                              {selectedDishIds.length === filteredDishes.length && filteredDishes.length > 0 ? (
                                <CheckSquare size={16} className="text-orange-500" />
                              ) : (
                                <Square size={16} />
                              )}
                            </button>
                          </th>
                          <th className="pb-2 font-bold">Dish</th>
                          <th className="pb-2 font-bold">Category</th>
                          <th className="pb-2 font-bold">Type</th>
                          <th className="pb-2 font-bold">Price</th>
                          <th className="pb-2 font-bold">Availability</th>
                          <th className="pb-2 font-bold">Status</th>
                          <th className="pb-2 font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/40">
                        {filteredDishes.map((dish) => {
                          const catName = categories.find((c) => c.id === dish.category_id)?.name || "-";
                          const isSelected = selectedDishIds.includes(dish.id);
                          return (
                            <tr
                              key={dish.id}
                              className={`transition-colors ${
                                isSelected ? "bg-orange-500/10" : "hover:bg-white/5"
                              }`}
                            >
                              <td className="py-3">
                                <button onClick={() => toggleSelectDish(dish.id)}>
                                  {isSelected ? (
                                    <CheckSquare size={16} className="text-orange-500" />
                                  ) : (
                                    <Square size={16} className="text-gray-500" />
                                  )}
                                </button>
                              </td>
                              <td className="py-3 font-bold flex items-center gap-3">
                                <div className="w-12 h-12 rounded-lg bg-black border border-gray-800 overflow-hidden shrink-0">
                                  <DishMedia src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                                </div>
                                <div>
                                  <p className="font-extrabold">{dish.name}</p>
                                  <p className="text-[10px] text-gray-400">{dish.short_description || "—"}</p>
                                </div>
                              </td>
                              <td className="py-3 font-medium text-gray-400">{catName}</td>
                              <td className="py-3">
                                <span className="text-[10px] font-bold">
                                  {dish.dish_type === "Veg" ? "🟢 Veg" : "🔴 Non-Veg"}
                                </span>
                              </td>
                              <td className="py-3 font-black text-orange-500">₹{dish.price}</td>
                              <td className="py-3">
                                <button
                                  onClick={() => handleToggleAvailability(dish)}
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    dish.availability === "Available" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                                  }`}
                                >
                                  {dish.availability}
                                </button>
                              </td>
                              <td className="py-3">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  dish.status === "Published" ? "bg-emerald-500/20 text-emerald-400" : dish.status === "Draft" ? "bg-amber-500/20 text-amber-400" : "bg-gray-700 text-gray-300"
                                }`}>
                                  {dish.status || "Published"}
                                </span>
                              </td>
                              <td className="py-3">
                                <div className="flex items-center gap-1">
                                  <button onClick={() => handleDuplicateDish(dish.id)} className="p-1 hover:text-white text-gray-400" title="Duplicate">
                                    <Copy size={14} />
                                  </button>
                                  <button onClick={() => { setEditingDish(dish); setIsDishModalOpen(true); }} className="p-1 hover:text-white text-gray-400" title="Edit">
                                    <Edit2 size={14} />
                                  </button>
                                  <button onClick={() => handleDeleteDish(dish.id)} className="p-1 hover:text-red-400 text-gray-400" title="Delete">
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-center">
                  <UtensilsCrossed size={40} className="text-gray-600 mb-3" />
                  <p className="text-sm font-bold text-gray-400">No dishes match your filter criteria.</p>
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* TAB 2: COMBOS */}
      {activeTab === "combos" && (
        <div className={`border rounded-[2rem] p-6 shadow-sm flex-1 ${
          isDark ? "bg-[#141414] border-gray-800 text-white" : "bg-white border-gray-100"
        }`}>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-black">Combo Packages & Offers</h3>
              <p className="text-xs text-gray-400">Create special meal bundles (e.g. Family Combo, Burger Feast).</p>
            </div>
            <button
              onClick={() => {
                setEditingCombo(null);
                setIsComboModalOpen(true);
              }}
              className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              <Plus size={16} /> Create Combo
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {combos.map((c) => (
              <div key={c.id} className="bg-black/50 border border-gray-800 rounded-2xl p-4 flex flex-col justify-between shadow-md">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-extrabold text-sm text-white">{c.name}</h4>
                    <span className="text-sm font-black text-orange-400">₹{c.price}</span>
                  </div>
                  <p className="text-xs text-gray-400 mb-3">{c.description || "Special package meal."}</p>
                  
                  <div className="space-y-1 mb-3 pt-2 border-t border-gray-800">
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Included Dishes:</p>
                    {c.items.map((item) => (
                      <p key={item.id} className="text-xs text-gray-300 flex items-center gap-1">
                        <CheckCircle2 size={12} className="text-green-400" />
                        {item.dish_name || "Dish"} × {item.quantity}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-gray-800/60">
                  <button
                    onClick={() => {
                      setEditingCombo(c);
                      setIsComboModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-gray-800 text-gray-300 hover:text-white rounded-lg text-xs font-bold"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteCombo(c.id)}
                    className="px-3 py-1.5 bg-red-950 text-red-300 hover:bg-red-900 rounded-lg text-xs font-bold"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CUSTOMER PREVIEW */}
      {activeTab === "preview" && (
        <div className={`border rounded-[2rem] p-6 shadow-sm flex-1 ${
          isDark ? "bg-[#141414] border-gray-800 text-white" : "bg-white border-gray-100"
        }`}>
          <CustomerMenuPreview
            categories={categories}
            dishes={dishes}
            combos={combos}
            restaurantName="ServIQ Restaurant"
          />
        </div>
      )}

      {/* Floating Bulk Actions Bar when items are selected */}
      <BulkActionsBar
        selectedDishIds={selectedDishIds}
        categories={categories}
        onClearSelection={() => setSelectedDishIds([])}
        onBulkHide={() => handleBulkAction("hide")}
        onBulkPublish={() => handleBulkAction("publish")}
        onBulkDelete={() => handleBulkAction("delete")}
        onBulkMoveCategory={(targetCatId) => handleBulkAction("move_category", { target_category_id: targetCatId })}
        onBulkChangeAvailability={(targetAvail) => handleBulkAction("change_availability", { target_availability: targetAvail })}
        onExport={handleExport}
      />

      {/* Modals */}
      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        category={editingCategory}
        onSuccess={fetchData}
      />

      <DishModal
        isOpen={isDishModalOpen}
        onClose={() => setIsDishModalOpen(false)}
        dish={editingDish}
        categories={categories}
        allDishes={dishes}
        defaultCategoryId={selectedCategory}
        onSuccess={fetchData}
      />

      <ComboModal
        isOpen={isComboModalOpen}
        onClose={() => setIsComboModalOpen(false)}
        combo={editingCombo}
        dishes={dishes}
        onSuccess={fetchData}
      />

    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={
      <div className="h-full flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-orange-500" />
      </div>
    }>
      <MenuContent />
    </Suspense>
  );
}
