"use client";

import { useEffect, useState } from "react";
import { Plus, Loader2, Receipt, LayoutGrid, Map, Users, QrCode, CheckCircle2, Clock, Sparkles } from "lucide-react";
import api from "@/lib/api";
import { Floor, Table } from "@/types";
import { FloorEditor } from "@/components/floor/floor-editor";
import { FloorModal } from "@/components/floor/floor-modal";
import { TableModal } from "@/components/table/table-modal";
import { TableBillingModal } from "@/components/table/table-billing-modal";

export default function TablesPage() {
  const [floors, setFloors] = useState<Floor[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [activeFloorId, setActiveFloorId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"pos" | "floor">("pos");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  
  const [loading, setLoading] = useState(true);
  const [isFloorModalOpen, setIsFloorModalOpen] = useState(false);
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [isBillingModalOpen, setIsBillingModalOpen] = useState(false);
  
  const [editingFloor, setEditingFloor] = useState<Floor | null>(null);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [billingTable, setBillingTable] = useState<Table | null>(null);

  const [isFloorInitialized, setIsFloorInitialized] = useState(false);
  const [activeOrders, setActiveOrders] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [floorsRes, tablesRes, dashRes] = await Promise.all([
        api.get<Floor[]>("/floors"),
        api.get<Table[]>("/tables"),
        api.get("/waiter/dashboard"),
      ]);
      setFloors(floorsRes.data);
      setTables(tablesRes.data);
      if (dashRes.data?.active_orders) {
        setActiveOrders(dashRes.data.active_orders);
      }
      if (!isFloorInitialized) {
        setIsFloorInitialized(true);
      }
    } catch (error) {
      console.error("Failed to load floors and tables", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (tableId: string, newStatus: string) => {
    setTables(prev => prev.map(t => t.id === tableId ? { ...t, status: newStatus as any } : t));
    try {
      await api.patch(`/tables/${tableId}/status`, { status: newStatus });
      fetchData();
    } catch (error) {
      console.error("Failed to update table status", error);
    }
  };

  const activeTables = tables.filter((t) => {
    const matchesFloor = !activeFloorId || t.floor_id === activeFloorId;
    const matchesStatus = statusFilter === "All" || t.status === statusFilter;
    return matchesFloor && matchesStatus;
  });

  const stats = {
    totalFloors: floors.length,
    totalTables: tables.length,
    available: tables.filter((t) => t.status === "Available").length,
    occupied: tables.filter((t) => t.status === "Occupied").length,
    cleaning: tables.filter((t) => t.status === "Cleaning Required").length,
    reserved: tables.filter((t) => t.status === "Reserved").length,
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col space-y-4 pt-1">
      
      {/* Header Bento Banner */}
      <div className="bg-[#fef3c7] border border-amber-200/80 rounded-[2rem] p-5 shadow-sm flex-shrink-0 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
          <div>
            <h1 className="text-2xl font-black text-[#78350f] mb-0.5">Real Restaurant Table & Billing POS</h1>
            <p className="text-[#92400e] text-xs font-bold">Real-time table status, seating management, running orders & 1-click billing.</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Switcher: POS Cards vs Floor Plan */}
            <div className="bg-white/90 border border-amber-300/80 p-1 rounded-xl flex items-center gap-1 shadow-sm">
              <button
                onClick={() => setViewMode("pos")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                  viewMode === "pos"
                    ? "bg-[#2ec4b6] text-black shadow-md"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <LayoutGrid size={14} /> POS Table Cards
              </button>

              <button
                onClick={() => setViewMode("floor")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                  viewMode === "floor"
                    ? "bg-[#2ec4b6] text-black shadow-md"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Map size={14} /> Floor Plan Layout
              </button>
            </div>

            <button 
              onClick={() => {
                setEditingFloor(null);
                setIsFloorModalOpen(true);
              }}
              className="px-4 py-2 bg-white hover:bg-gray-50 text-gray-900 border border-amber-300/80 rounded-xl text-xs font-bold transition-all shadow-sm"
            >
              Add Floor
            </button>

            <button 
              onClick={() => {
                if (!activeFloorId) return alert("Please create a floor first");
                setEditingTable(null);
                setIsTableModalOpen(true);
              }}
              className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md"
            >
              <Plus size={14} strokeWidth={3} /> Add Table
            </button>
          </div>
        </div>

        {/* Status Filter Metrics Bar */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <button 
            onClick={() => setStatusFilter("All")} 
            className={`rounded-xl p-3 border text-left transition-all ${
              statusFilter === "All" 
                ? "bg-[#78350f] text-white border-[#78350f] shadow-md scale-[1.02]" 
                : "bg-white/90 text-gray-900 border-amber-300/80 hover:bg-amber-100/50"
            }`}
          >
            <p className={`text-[10px] mb-1 font-extrabold ${statusFilter === "All" ? "text-amber-100" : "text-[#78350f]"}`}>Total Tables</p>
            <p className="text-2xl font-black">{stats.totalTables}</p>
          </button>

          <button 
            onClick={() => setStatusFilter("Available")} 
            className={`rounded-xl p-3 border text-left transition-all ${
              statusFilter === "Available" 
                ? "bg-emerald-700 text-white border-emerald-700 shadow-md scale-[1.02]" 
                : "bg-emerald-100/90 text-emerald-950 border-emerald-300/80 hover:bg-emerald-200/80"
            }`}
          >
            <p className={`text-[10px] mb-1 font-extrabold ${statusFilter === "Available" ? "text-emerald-100" : "text-emerald-900"}`}>Available 🟢</p>
            <p className="text-2xl font-black">{stats.available}</p>
          </button>

          <button 
            onClick={() => setStatusFilter("Occupied")} 
            className={`rounded-xl p-3 border text-left transition-all ${
              statusFilter === "Occupied" 
                ? "bg-red-700 text-white border-red-700 shadow-md scale-[1.02]" 
                : "bg-red-100/90 text-red-950 border-red-300/80 hover:bg-red-200/80"
            }`}
          >
            <p className={`text-[10px] mb-1 font-extrabold ${statusFilter === "Occupied" ? "text-red-100" : "text-red-900"}`}>Occupied 🔴</p>
            <p className="text-2xl font-black">{stats.occupied}</p>
          </button>

          <button 
            onClick={() => setStatusFilter("Cleaning Required")} 
            className={`rounded-xl p-3 border text-left transition-all ${
              statusFilter === "Cleaning Required" 
                ? "bg-amber-700 text-white border-amber-700 shadow-md scale-[1.02]" 
                : "bg-amber-100/90 text-amber-950 border-amber-300/80 hover:bg-amber-200/80"
            }`}
          >
            <p className={`text-[10px] mb-1 font-extrabold ${statusFilter === "Cleaning Required" ? "text-amber-100" : "text-amber-900"}`}>Cleaning 🟡</p>
            <p className="text-2xl font-black">{stats.cleaning}</p>
          </button>

          <button 
            onClick={() => setStatusFilter("Reserved")} 
            className={`rounded-xl p-3 border text-left transition-all ${
              statusFilter === "Reserved" 
                ? "bg-blue-700 text-white border-blue-700 shadow-md scale-[1.02]" 
                : "bg-blue-100/90 text-blue-950 border-blue-300/80 hover:bg-blue-200/80"
            }`}
          >
            <p className={`text-[10px] mb-1 font-extrabold ${statusFilter === "Reserved" ? "text-blue-100" : "text-blue-900"}`}>Reserved 🔵</p>
            <p className="text-2xl font-black">{stats.reserved}</p>
          </button>

          <div className="bg-white/90 rounded-xl p-3 border border-amber-300/80 text-left text-gray-900 shadow-sm">
            <p className="text-[10px] text-[#78350f] mb-1 font-extrabold">Total Floors</p>
            <p className="text-2xl font-black text-gray-900">{stats.totalFloors}</p>
          </div>
        </div>
      </div>

      {/* Main Table Content Container */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 flex-1 min-h-0 flex flex-col relative overflow-hidden">
        
        {/* Floor Selection Tabs */}
        <div className="flex items-center justify-between px-5 pt-3 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveFloorId(null)}
              className={`px-4 py-2 font-bold text-xs transition-all whitespace-nowrap rounded-t-xl ${
                activeFloorId === null
                  ? "bg-white text-orange-600 border-b-2 border-orange-500 shadow-sm"
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-100/60"
              }`}
            >
              All Floors ({tables.length})
            </button>
            {floors.map((floor) => (
              <button
                key={floor.id}
                onClick={() => setActiveFloorId(floor.id)}
                onDoubleClick={() => {
                  setEditingFloor(floor);
                  setIsFloorModalOpen(true);
                }}
                className={`px-4 py-2 font-bold text-xs transition-all whitespace-nowrap rounded-t-xl ${
                  activeFloorId === floor.id
                    ? "bg-white text-orange-600 border-b-2 border-orange-500 shadow-sm"
                    : "text-gray-500 hover:text-gray-900 hover:bg-gray-100/60"
                }`}
              >
                {floor.name}
              </button>
            ))}
          </div>

          <p className="text-[11px] font-bold text-gray-500 hidden sm:block">
            Showing {activeTables.length} tables
          </p>
        </div>

        {/* View Mode 1: Real POS Table Cards Grid */}
        {viewMode === "pos" && (
          <div className="flex-1 overflow-y-auto p-5 bg-gray-50/40">
            {activeTables.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {activeTables.map((table) => {
                  const floorName = floors.find((f) => f.id === table.floor_id)?.name || "Main Hall";
                  const tableOrders = activeOrders.filter((o) => o.table_id === table.id);
                  const activeOrd = tableOrders[0] || null;
                  const effectiveStatus = table.status;
                  
                  const isBillRequested = effectiveStatus === "Bill Requested" || effectiveStatus === "BILL REQUESTED";
                  const isOccupied = effectiveStatus === "Occupied" || effectiveStatus === "Dining" || effectiveStatus === "Order Confirmed" || effectiveStatus === "Preparing" || effectiveStatus === "Ready" || isBillRequested;
                  const isCleaning = effectiveStatus === "Cleaning Required";
                  const isReserved = effectiveStatus === "Reserved";

                  const allTableItems = tableOrders.flatMap((o) => o.items || []);
                  const itemNames = allTableItems
                    .map((i: any) => i.dish_name || i.dish_name_snapshot || i.dish?.name || "Item")
                    .filter(Boolean);
                    
                  const runningOrderText = itemNames.length > 0
                    ? `${itemNames.length} Items (${itemNames.slice(0, 2).join(", ")})`
                    : isOccupied
                    ? "Active Order"
                    : "No Active Order";

                  const liveBillTotal = isOccupied ? tableOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0) : 0;

                  return (
                    <div
                      key={table.id}
                      className={`rounded-3xl p-5 border-2 shadow-md transition-all duration-300 flex flex-col justify-between relative group hover:scale-[1.02] ${
                        isOccupied
                          ? "bg-amber-950 text-white border-amber-700 shadow-amber-950/20"
                          : isCleaning
                          ? "bg-yellow-50 text-yellow-950 border-yellow-300"
                          : isReserved
                          ? "bg-blue-50 text-blue-950 border-blue-300"
                          : "bg-white text-gray-900 border-gray-200"
                      }`}
                    >
                      {/* Top Header Row */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className={`text-xl font-black px-3 py-1 rounded-2xl ${
                            isOccupied ? "bg-amber-800 text-amber-100" : "bg-gray-100 text-gray-900"
                          }`}>
                            {table.table_number}
                          </span>
                          <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{floorName}</p>
                            <p className="text-xs font-bold flex items-center gap-1">
                              <Users size={12} /> {table.capacity} Seater ({table.shape})
                            </p>
                          </div>
                        </div>

                        {/* Status Select Badge */}
                        <select
                          value={effectiveStatus}
                          onChange={(e) => handleStatusChange(table.id, e.target.value)}
                          className={`text-xs font-black px-2.5 py-1 rounded-xl border outline-none cursor-pointer ${
                            isBillRequested
                              ? "bg-amber-500/30 text-amber-200 border-amber-500/50 font-black"
                              : isOccupied
                              ? "bg-red-500/30 text-red-200 border-red-500/50"
                              : isCleaning
                              ? "bg-yellow-200 text-yellow-900 border-yellow-400"
                              : isReserved
                              ? "bg-blue-200 text-blue-900 border-blue-400"
                              : "bg-emerald-100 text-emerald-900 border-emerald-300"
                          }`}
                        >
                          <option value="Available">Available 🟢</option>
                          <option value="Occupied">Occupied 🔴</option>
                          <option value="Waiting for Order">Waiting 🟡</option>
                          <option value="Preparing">Preparing 🟠</option>
                          <option value="Ready">Ready 🟣</option>
                          <option value="Bill Requested">Bill Requested 💰</option>
                          <option value="Cleaning Required">Cleaning 🧹</option>
                          <option value="Reserved">Reserved 🔵</option>
                        </select>
                      </div>

                      {/* Middle Order & Bill Summary */}
                      <div className={`p-3 rounded-2xl my-3 border ${
                        isOccupied 
                          ? "bg-black/40 border-amber-800/80" 
                          : "bg-gray-50 border-gray-100"
                      }`}>
                        <div className="flex items-center justify-between text-xs font-bold mb-1">
                          <span className="text-gray-400">Running Order:</span>
                          <span className={isOccupied ? "text-orange-400" : "text-gray-700"}>
                            {runningOrderText}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between pt-1 border-t border-gray-800/20">
                          <span className="text-[10px] uppercase font-extrabold text-gray-400">Live Bill Total:</span>
                          <span className={`text-xl font-black ${isOccupied ? "text-orange-400" : "text-gray-900"}`}>
                            ₹{liveBillTotal}
                          </span>
                        </div>
                      </div>

                      {/* Bottom Action Bar */}
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <button
                          onClick={() => {
                            setBillingTable(table);
                            setIsBillingModalOpen(true);
                          }}
                          className={`py-2 px-2 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all shadow-sm ${
                            isOccupied
                              ? "bg-[#2ec4b6] text-black hover:bg-[#2ec4b6]/90 shadow-[#2ec4b6]/20"
                              : "bg-orange-500 text-white hover:bg-orange-600"
                          }`}
                        >
                          <Receipt size={13} /> Bill
                        </button>

                        <a
                          href={`/menu/${table.qr_token}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-2 bg-gray-800 hover:bg-orange-500/20 hover:text-orange-400 border border-gray-700 text-gray-200 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 text-center transition-colors"
                        >
                          <QrCode size={13} /> QR Menu
                        </a>

                        <button
                          onClick={() => {
                            setEditingTable(table);
                            setIsTableModalOpen(true);
                          }}
                          className="py-2 px-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-[11px] font-bold text-center"
                        >
                          Edit
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center p-8">
                <p className="text-gray-500 font-bold">No tables match the selected status filter.</p>
              </div>
            )}
          </div>
        )}

        {/* View Mode 2: Interactive Floor Layout */}
        {viewMode === "floor" && (
          <div className="flex-1 relative overflow-auto p-5 bg-gray-50/60">
            {activeFloorId ? (
              <FloorEditor 
                floor={floors.find(f => f.id === activeFloorId)!} 
                tables={activeTables}
                onUpdateTable={(updatedTable) => {
                  setTables(tables.map(t => t.id === updatedTable.id ? updatedTable : t));
                }}
                onEditTable={(table) => {
                  setEditingTable(table);
                  setIsTableModalOpen(true);
                }}
                onBillTable={(table) => {
                  setBillingTable(table);
                  setIsBillingModalOpen(true);
                }}
              />
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500 font-bold">
                Please select a specific floor above to view the layout plan.
              </div>
            )}
          </div>
        )}

      </div>

      <FloorModal 
        isOpen={isFloorModalOpen} 
        onClose={() => setIsFloorModalOpen(false)} 
        floor={editingFloor}
        onSuccess={fetchData}
      />

      <TableModal 
        isOpen={isTableModalOpen} 
        onClose={() => setIsTableModalOpen(false)} 
        table={editingTable}
        floorId={activeFloorId!}
        onSuccess={fetchData}
      />

      <TableBillingModal
        isOpen={isBillingModalOpen}
        onClose={() => setIsBillingModalOpen(false)}
        table={billingTable}
        onSuccess={fetchData}
      />
    </div>
  );
}
