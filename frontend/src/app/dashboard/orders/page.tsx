"use client";

import { useEffect, useState } from "react";
import {
  ClipboardList,
  Clock,
  CheckCircle,
  Users,
  Utensils,
  Search,
  Plus,
  RefreshCw,
  Sparkles,
  AlertCircle,
  Receipt,
  ChefHat,
  Bell
} from "lucide-react";
import api from "@/lib/api";
import { Table, Order, TableSession } from "@/types";
import { TakeOrderModal } from "@/components/waiter/take-order-modal";
import { TableOrderDetailsModal } from "@/components/waiter/table-order-details-modal";
import { FloatingOrderActions } from "@/components/waiter/floating-order-actions";
import { BillRequestModal } from "@/components/waiter/bill-request-modal";
import { BillRequestsQueue } from "@/components/dashboard/bill-requests-queue";

interface WaiterDashboardData {
  waiter: {
    id: string;
    name: string;
    email: string;
    role: string;
    employee_id: string;
    assigned_shift: string;
  };
  metrics: {
    orders_taken_today: number;
    active_tables_count: number;
    completed_orders_count: number;
    pending_bills_count: number;
    avg_order_time: string;
  };
  active_orders: Order[];
}

export default function WaiterDashboardPage() {
  const [data, setData] = useState<WaiterDashboardData | null>(null);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [activeTab, setActiveTab] = useState<"ACTIVE" | "HISTORY">("ACTIVE");
  const [historyOrders, setHistoryOrders] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  const fetchOrderHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await api.get("/orders");
      setHistoryOrders(res.data.orders || []);
    } catch (err) {
      console.error("Failed to load order history", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Modals
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedSession, setSelectedSession] = useState<TableSession | null>(null);
  const [isTakeOrderOpen, setIsTakeOrderOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isBillRequestOpen, setIsBillRequestOpen] = useState(false);

  const handleRequestBillClick = async (tbl: Table) => {
    setSelectedTable(tbl);
    try {
      const res = await api.get(`/table-sessions/tables/${tbl.id}`);
      if (res.data.session) {
        setSelectedSession(res.data.session);
        setIsBillRequestOpen(true);
      } else {
        const openRes = await api.post(`/table-sessions/tables/${tbl.id}/open`, { guest_count: tbl.capacity || 2 });
        setSelectedSession(openRes.data.session);
        setIsBillRequestOpen(true);
      }
    } catch (err) {
      console.error("Failed to fetch session for bill request:", err);
    }
  };

  // Live Time
  const [currentTime, setCurrentTime] = useState("");

  useEffect(() => {
    updateTime();
    const timer = setInterval(updateTime, 1000);
    loadDashboard();
    return () => clearInterval(timer);
  }, []);

  const updateTime = () => {
    const now = new Date();
    setCurrentTime(
      now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) +
        " • " +
        now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })
    );
  };

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [dashRes, tablesRes] = await Promise.all([
        api.get<WaiterDashboardData>("/waiter/dashboard"),
        api.get("/tables"),
      ]);
      setData(dashRes.data);
      setTables(tablesRes.data || []);
    } catch (err: any) {
      console.error("Failed to load waiter dashboard", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredTables = tables.filter((t) => {
    if (statusFilter === "All") return true;
    return t.status === statusFilter;
  });

  const getTableStatusColor = (status: string) => {
    switch (status) {
      case "Available":
        return "bg-emerald-950/80 border-emerald-500/50 text-emerald-300 ring-emerald-500/20";
      case "Waiting for Order":
        return "bg-blue-950/80 border-blue-500/50 text-blue-300 ring-blue-500/20 animate-pulse";
      case "Order Confirmed":
        return "bg-indigo-950/80 border-indigo-500/50 text-indigo-300 ring-indigo-500/20";
      case "Preparing":
        return "bg-orange-950/80 border-orange-500/50 text-orange-300 ring-orange-500/20 animate-pulse";
      case "Ready":
        return "bg-purple-950/80 border-purple-500/50 text-purple-300 ring-purple-500/20 animate-bounce";
      case "Serving":
      case "Dining":
        return "bg-teal-950/80 border-teal-500/50 text-teal-300 ring-teal-500/20";
      case "Bill Requested":
        return "bg-yellow-950/80 border-yellow-500/50 text-yellow-300 ring-yellow-500/20";
      case "Completed":
        return "bg-gray-900 border-gray-800 text-gray-400";
      case "Cleaning Required":
        return "bg-red-950/80 border-red-500/50 text-red-300 ring-red-500/20";
      default:
        return "bg-gray-900 border-gray-800 text-gray-300";
    }
  };

  const handleTableClick = (table: Table) => {
    setSelectedTable(table);
    const activeOrd = data?.active_orders.find((o) => o.table_id === table.id) || null;
    setSelectedOrder(activeOrd);

    const isBillRequested =
      table.status === "Bill Requested" ||
      table.status === "Billing In Progress" ||
      (activeOrd && (activeOrd.status === "Bill Requested" || activeOrd.status === "Billing In Progress"));

    if (table.status === "Available") {
      setIsTakeOrderOpen(true);
    } else if (isBillRequested) {
      handleRequestBillClick(table);
    } else {
      setIsDetailsOpen(true);
    }
  };

  return (
    <div className="space-y-6">

        {/* Waiter Shift Header */}
        <div className="bg-gradient-to-r from-gray-900 via-[#18181b] to-gray-900 border border-gray-800 rounded-3xl p-5 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                {data?.waiter.employee_id || "STAFF-01"}
              </span>
              <span className="text-xs text-gray-400 font-semibold">• {data?.waiter.assigned_shift || "Morning Shift"}</span>
            </div>
            <h1 className="text-2xl font-black text-white mt-1">
              Welcome back, {data?.waiter.name || "Waiter"} 👋
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Manage active dining tables, record orders, and send confirmed items directly to the Kitchen KDS.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-xs font-bold text-gray-300 flex items-center gap-1.5 justify-end">
                <Clock size={14} className="text-orange-400" /> {currentTime}
              </p>
              <p className="text-[10px] text-gray-400 font-medium">Live Waiter Floor Station</p>
            </div>
            <button
              onClick={loadDashboard}
              className="p-2.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 rounded-xl text-gray-300 hover:text-white transition-colors"
              title="Refresh Dashboard"
            >
              <RefreshCw size={16} className={loading ? "animate-spin text-orange-500" : ""} />
            </button>
          </div>
        </div>

        {/* 4 Performance Metric Bento Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gray-900/90 border border-gray-800/80 rounded-3xl p-4 flex items-center justify-between shadow-xl">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Orders Today</p>
              <p className="text-2xl font-black text-white mt-1">{data?.metrics.orders_taken_today ?? 0}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/30 text-orange-400 flex items-center justify-center">
              <ClipboardList size={24} />
            </div>
          </div>

          <div className="bg-gray-900/90 border border-gray-800/80 rounded-3xl p-4 flex items-center justify-between shadow-xl">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Active Tables</p>
              <p className="text-2xl font-black text-amber-400 mt-1">{data?.metrics.active_tables_count ?? 0}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Utensils size={24} />
            </div>
          </div>

          <div className="bg-gray-900/90 border border-gray-800/80 rounded-3xl p-4 flex items-center justify-between shadow-xl">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Avg Service Time</p>
              <p className="text-2xl font-black text-emerald-400 mt-1">{data?.metrics.avg_order_time ?? "12m"}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Clock size={24} />
            </div>
          </div>

          <div className="bg-gray-900/90 border border-gray-800/80 rounded-3xl p-4 flex items-center justify-between shadow-xl">
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Pending Bills</p>
              <p className="text-2xl font-black text-yellow-400 mt-1">{data?.metrics.pending_bills_count ?? 0}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 flex items-center justify-center">
              <Receipt size={24} />
            </div>
          </div>
        </div>

        {/* 7 Color Indicators Legend & Status Filter */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-base text-white flex items-center gap-2">
              <span>Restaurant Floor Map</span>
              <span className="text-xs font-bold text-gray-400">({tables.length} Tables)</span>
            </h3>

            {/* Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar text-xs font-bold">
              {["All", "Available", "Waiting for Order", "Preparing", "Ready", "Bill Requested", "Cleaning Required"].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full whitespace-nowrap border transition-all ${
                    statusFilter === st
                      ? "bg-orange-500 border-orange-400 text-white shadow-md"
                      : "bg-gray-900/80 border-gray-800 text-gray-400 hover:text-white"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Table Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filteredTables.map((table) => {
              const activeOrd = data?.active_orders.find((o) => o.table_id === table.id);

              return (
                <div
                  key={table.id}
                  onClick={() => handleTableClick(table)}
                  className={`border rounded-3xl p-3.5 flex flex-col justify-between cursor-pointer transition-all duration-300 hover:scale-[1.03] shadow-lg ${getTableStatusColor(
                    table.status
                  )}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black uppercase">Table {table.table_number}</span>
                    <span className="text-[10px] font-extrabold flex items-center gap-1 opacity-90">
                      <Users size={10} /> {table.capacity}
                    </span>
                  </div>

                  <div className="space-y-1 my-2">
                    <p className="text-[11px] font-bold truncate">
                      {activeOrd ? `Order #${activeOrd.id.slice(0, 5)}` : "No Active Order"}
                    </p>
                    <p className="text-[10px] opacity-80 truncate">
                      {activeOrd ? `${activeOrd.items.length} items • ₹${activeOrd.total_amount}` : "Ready for Diners"}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-extrabold">
                    <span>{table.status}</span>
                    <Plus size={14} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Orders List & History Section */}
        <div className="bg-gray-900/90 border border-gray-800 rounded-3xl p-5 space-y-4 shadow-2xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-black text-base text-white">
                {activeTab === "ACTIVE" ? "Active Orders Pipeline" : "Recent Orders History"}
              </h3>
              <p className="text-xs text-gray-400">
                {activeTab === "ACTIVE"
                  ? "Live order status transitions sent to Kitchen KDS"
                  : "All completed, past, and settled dining orders"}
              </p>
            </div>

            {/* Tab Selector Buttons */}
            <div className="flex gap-2 p-1 bg-black/60 border border-gray-800 rounded-2xl">
              <button
                type="button"
                onClick={() => setActiveTab("ACTIVE")}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                  activeTab === "ACTIVE"
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                🟢 Active Pipeline ({data?.active_orders?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("HISTORY");
                  if (historyOrders.length === 0) fetchOrderHistory();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                  activeTab === "HISTORY"
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                📜 Recent Order History
              </button>
            </div>
          </div>

          {activeTab === "ACTIVE" ? (
            data?.active_orders && data.active_orders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-800 text-gray-400 font-extrabold uppercase text-[10px] tracking-wider">
                      <th className="pb-3">Table</th>
                      <th className="pb-3">Items</th>
                      <th className="pb-3">Waiter</th>
                      <th className="pb-3">Total Amount</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/60 font-semibold text-gray-200">
                    {data.active_orders.map((ord) => {
                      const itemNames = (ord.items || [])
                        .map((i: any) => i.dish_name || i.dish_name_snapshot || i.dish?.name || "Dish Item")
                        .filter(Boolean);

                      return (
                        <tr key={ord.id} className="hover:bg-gray-800/40 transition-colors">
                          <td className="py-3.5 font-bold text-white">Table {ord.table_number}</td>
                          <td className="py-3.5 text-gray-300">
                            {itemNames.length > 0
                              ? itemNames.slice(0, 2).join(", ") + (itemNames.length > 2 ? ` +${itemNames.length - 2} more` : "")
                              : "Standard Order"}
                          </td>
                          <td className="py-3.5 text-gray-400">{ord.waiter_name || "Staff"}</td>
                          <td className="py-3.5 font-black text-orange-400">₹{ord.total_amount}</td>
                          <td className="py-3.5">
                            <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 px-2.5 py-1 rounded-full text-[10px] font-extrabold">
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3.5 text-right">
                            <button
                              onClick={() => {
                                const tbl = tables.find((t) => t.id === ord.table_id) || null;
                                setSelectedTable(tbl);
                                setSelectedOrder(ord);
                                setIsDetailsOpen(true);
                              }}
                              className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-[11px] font-bold transition-colors"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-gray-500">No active orders right now.</div>
            )
          ) : (
            /* HISTORY TAB */
            loadingHistory ? (
              <div className="text-center py-8 text-xs text-gray-400">Loading Order History...</div>
            ) : historyOrders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-800 text-gray-400 font-extrabold uppercase text-[10px] tracking-wider">
                      <th className="pb-3">Order ID / Table</th>
                      <th className="pb-3">Ordered Items</th>
                      <th className="pb-3">Waiter</th>
                      <th className="pb-3">Total (₹)</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/60 font-semibold text-gray-200">
                    {historyOrders.map((ord: any) => {
                      const itemNames = (ord.items || [])
                        .map((i: any) => i.dish_name || i.dish_name_snapshot || i.dish?.name || "Dish Item")
                        .filter(Boolean);

                      return (
                        <tr key={ord.id} className="hover:bg-gray-800/40 transition-colors">
                          <td className="py-3.5">
                            <span className="font-bold text-white block">Table {ord.table_number || "N/A"}</span>
                            <span className="text-[10px] text-gray-500 font-mono">#{ord.id.slice(0, 6)}</span>
                          </td>
                          <td className="py-3.5 text-gray-300">
                            {itemNames.length > 0
                              ? itemNames.slice(0, 3).join(", ") + (itemNames.length > 3 ? ` +${itemNames.length - 3} more` : "")
                              : "Order Items"}
                          </td>
                          <td className="py-3.5 text-gray-400">{ord.waiter_name || "Staff"}</td>
                          <td className="py-3.5 font-black text-emerald-400">₹{ord.total_amount}</td>
                          <td className="py-3.5">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                              ord.status === "Completed"
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                : "bg-gray-800 text-gray-400"
                            }`}>
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3.5 text-right">
                            <button
                              onClick={() => {
                                const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
                                window.open(`${backendUrl}/orders/${ord.id}/pdf`, "_blank");
                              }}
                              className="px-3 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-[11px] font-black shadow-md transition-all flex items-center gap-1.5 ml-auto"
                            >
                              📄 View Receipt
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-gray-500">No order history records found.</div>
            )
          )}
        </div>

      {/* Take Order Modal */}
      <TakeOrderModal
        table={selectedTable}
        isOpen={isTakeOrderOpen}
        onClose={() => setIsTakeOrderOpen(false)}
        onOrderConfirmed={loadDashboard}
      />

      {/* Table Details Modal */}
      <TableOrderDetailsModal
        table={selectedTable}
        order={selectedOrder}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        onRefresh={loadDashboard}
        onOpenTakeOrder={(tbl) => {
          setSelectedTable(tbl);
          setIsTakeOrderOpen(true);
        }}
        onRequestBill={(tbl) => {
          handleRequestBillClick(tbl);
        }}
      />

      {/* Bill Request Modal */}
      <BillRequestModal
        table={selectedTable}
        session={selectedSession}
        isOpen={isBillRequestOpen}
        onClose={() => setIsBillRequestOpen(false)}
        onRefresh={loadDashboard}
      />

      {/* Transparent Floating Action Button (FAB) for Quick Order Entry */}
      <FloatingOrderActions
        tables={tables}
        onSelectTableForOrder={handleTableClick}
        onRefresh={loadDashboard}
      />
    </div>
  );
}
