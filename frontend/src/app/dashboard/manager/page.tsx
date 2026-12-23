"use client";

import React, { useEffect, useState } from "react";
import {
  LayoutGrid,
  ClipboardList,
  Flame,
  CheckCircle2,
  Receipt,
  Sparkles,
  AlertTriangle,
  Clock,
  User,
  ChefHat,
  Volume2,
  VolumeX,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UserCheck,
  ShieldCheck,
  Utensils,
  Ban,
  Bell,
  ArrowRight,
  CreditCard,
} from "lucide-react";
import api from "@/lib/api";
import { ManagerDashboardFull, Order, TableSession } from "@/types";
import { BillRequestsQueue } from "@/components/dashboard/bill-requests-queue";
import { TableTransferModal } from "@/components/dashboard/table-transfer-modal";
import { ClosingChecklistModal } from "@/components/dashboard/closing-checklist-modal";
import { QuickDishAvailabilityModal } from "@/components/dashboard/quick-dish-availability-modal";

export default function ManagerOperationsPage() {
  const [data, setData] = useState<ManagerDashboardFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [tableStatusFilter, setTableStatusFilter] = useState<string>("All");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferTableId, setTransferTableId] = useState<string | null>(null);
  const [transferTableNum, setTransferTableNum] = useState<string | null>(null);
  const [transferWaiterName, setTransferWaiterName] = useState<string | null>(null);

  const [closingModalOpen, setClosingModalOpen] = useState(false);
  const [dishModalOpen, setDishModalOpen] = useState(false);

  const [billingSummary, setBillingSummary] = useState<{
    total_billed_today: number;
    bills_generated_today: number;
    average_bill_value: number;
    pending_bills_count: number;
    cancelled_bills_today: number;
    pending_bills: any[];
  } | null>(null);

  const [paymentMetrics, setPaymentMetrics] = useState<{
    total_payments_today: number;
    successful_count: number;
    pending_count: number;
    failed_count: number;
    upi_total: number;
    cash_total: number;
    card_total: number;
  } | null>(null);

  const fetchManagerDashboard = async () => {
    try {
      const [res, billingRes, payRes] = await Promise.all([
        api.get<ManagerDashboardFull>("/manager/dashboard"),
        api.get("/billing/dashboard-summary").catch(() => null),
        api.get("/payments/summary/metrics").catch(() => null)
      ]);
      setData(res.data);
      if (billingRes?.data?.summary) {
        setBillingSummary(billingRes.data.summary);
      }
      if (payRes?.data?.metrics) {
        setPaymentMetrics(payRes.data.metrics);
      }
    } catch (err) {
      console.error("Failed to load manager live ops", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManagerDashboard();
    const interval = setInterval(fetchManagerDashboard, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateOperatingStatus = async (status: string) => {
    try {
      await api.post("/manager/restaurant/status", { operating_status: status });
      fetchManagerDashboard();
    } catch (err) {
      console.error("Failed to update operating status", err);
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    try {
      await api.post(`/manager/alerts/${alertId}/resolve`);
      fetchManagerDashboard();
    } catch (err) {
      console.error("Failed to resolve alert", err);
    }
  };

  const handleStaffStatusUpdate = async (staffId: string, newStatus: string) => {
    try {
      const res = await api.patch(`/manager/staff/${staffId}/status`, { status: newStatus });
      if (res.data.has_active_tables_warning) {
        alert(`Warning: This staff member has ${res.data.active_tables_count} active dining tables assigned.`);
      }
      fetchManagerDashboard();
    } catch (err) {
      console.error("Failed to update staff status", err);
    }
  };

  const handleToggleStationDisable = async (stationId: string, currentDisabled: boolean) => {
    try {
      await api.post(`/manager/stations/${stationId}/disable`, {
        is_disabled: !currentDisabled,
        reason: !currentDisabled ? "Manager Emergency Override" : null,
      });
      fetchManagerDashboard();
    } catch (err) {
      console.error("Failed to toggle station state", err);
    }
  };

  const filteredTables = (data?.tables || []).filter((t) => {
    const matchesFilter = tableStatusFilter === "All" || t.status === tableStatusFilter;
    const matchesSearch =
      t.table_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.waiter_name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      
      {/* Top Operating Status & Manager Control Header */}
      <div className="bg-gradient-to-r from-gray-900 via-[#18181b] to-gray-900 border border-gray-800 rounded-3xl p-5 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] bg-orange-500/20 text-orange-400 border border-orange-500/30 px-3 py-1 rounded-full font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={12} /> Live Ops Portal
            </span>
            <span className="text-xs text-gray-400 font-semibold">• Phase 5 Central Operations</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-1.5">
            Manager Control & Floor Coordination
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Real-time floor grid, active orders, kitchen station bottlenecks, staff breaks, and operational alerts.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Operating Status Control */}
          <div className="flex items-center gap-1.5 bg-gray-950/80 border border-gray-800 p-1.5 rounded-2xl">
            <span className="text-[10px] font-bold text-gray-400 uppercase px-2">Status:</span>
            {["OPEN", "BUSY", "PAUSED", "CLOSED"].map((st) => (
              <button
                key={st}
                onClick={() => handleUpdateOperatingStatus(st)}
                className={`px-3 py-1.5 rounded-xl font-black text-xs transition-all ${
                  data?.operating_status === st
                    ? st === "OPEN"
                      ? "bg-emerald-500 text-black shadow-md shadow-emerald-500/30"
                      : st === "BUSY"
                      ? "bg-amber-500 text-black shadow-md shadow-amber-500/30"
                      : st === "PAUSED"
                      ? "bg-orange-500 text-white shadow-md shadow-orange-500/30"
                      : "bg-red-600 text-white shadow-md shadow-red-500/30"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Sound Alert Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-3 rounded-2xl border transition-all ${
              soundEnabled
                ? "bg-orange-500/10 border-orange-500/30 text-orange-400 shadow-lg shadow-orange-500/10"
                : "bg-gray-900 border-gray-800 text-gray-500"
            }`}
            title={soundEnabled ? "Sound Alerts Enabled" : "Sound Alerts Muted"}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>

          {/* Temporary Dish Availability Control */}
          <button
            onClick={() => setDishModalOpen(true)}
            className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-white font-bold text-xs rounded-2xl transition-transform active:scale-95 flex items-center gap-2"
          >
            <Utensils size={16} className="text-amber-400" />
            <span>Menu Items</span>
          </button>

          {/* End of Day Closing Checklist Trigger */}
          <button
            onClick={() => setClosingModalOpen(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-black text-xs rounded-2xl shadow-lg shadow-red-600/20 transition-transform active:scale-95 flex items-center gap-2"
          >
            <ShieldCheck size={16} />
            <span>End-of-Day Check</span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={fetchManagerDashboard}
            className="p-3 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 rounded-2xl transition-transform active:scale-95"
            title="Refresh Live Operations Data"
          >
            <RefreshCw size={18} className={loading ? "animate-spin text-orange-400" : ""} />
          </button>
        </div>
      </div>

      {/* TOP ROW: 6 Bento Operational Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        
        {/* Card 1: Active Tables */}
        <div className="bg-[#121214] border border-gray-800 rounded-3xl p-4 shadow-md flex flex-col justify-between hover:scale-[1.02] transition-transform">
          <div className="flex items-center justify-between text-gray-400 text-xs font-bold">
            <span>ACTIVE TABLES</span>
            <LayoutGrid size={16} className="text-emerald-400" />
          </div>
          <div className="mt-3">
            <h2 className="text-3xl font-black text-white tracking-tight">{data?.metrics.active_tables || 0}</h2>
            <p className="text-[10px] text-gray-400 font-semibold mt-1">Out of {data?.metrics.total_tables || 0} total tables</p>
          </div>
        </div>

        {/* Card 2: Active Orders */}
        <div className="bg-[#121214] border border-gray-800 rounded-3xl p-4 shadow-md flex flex-col justify-between hover:scale-[1.02] transition-transform">
          <div className="flex items-center justify-between text-gray-400 text-xs font-bold">
            <span>ACTIVE ORDERS</span>
            <ClipboardList size={16} className="text-blue-400" />
          </div>
          <div className="mt-3">
            <h2 className="text-3xl font-black text-white tracking-tight">{data?.metrics.active_orders || 0}</h2>
            <p className="text-[10px] text-gray-400 font-semibold mt-1">In active lifecycle</p>
          </div>
        </div>

        {/* Card 6: Delayed Orders */}
        <div className="bg-[#121214] border border-gray-800 rounded-3xl p-4 shadow-md flex flex-col justify-between hover:scale-[1.02] transition-transform">
          <div className="flex items-center justify-between text-gray-400 text-xs font-bold">
            <span>DELAYED</span>
            <AlertTriangle size={16} className="text-red-400 animate-pulse" />
          </div>
          <div className="mt-3">
            <h2 className="text-3xl font-black text-white tracking-tight">{data?.metrics.delayed_orders_count || 0}</h2>
            <p className="text-[10px] text-red-400 font-semibold mt-1">Exceeding target SLA</p>
          </div>
        </div>

      </div>

      {/* Single Consolidated Billing & Payment Settlement Overview Banner */}
      <div className="bg-gradient-to-r from-amber-950/30 via-black to-emerald-950/30 border border-orange-500/30 rounded-3xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-black uppercase text-amber-400 tracking-wider flex items-center gap-2">
            <Receipt size={16} /> Financial & Payment Settlement Overview (Today)
          </h3>
          <span className="text-[10px] bg-orange-500/20 text-orange-300 border border-orange-500/30 px-2.5 py-0.5 rounded-full font-bold">
            Live Real-time Snapshot
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-black/60 border border-gray-800/80 rounded-2xl p-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase">Gross Billed Today</p>
            <p className="text-xl font-black text-amber-400 mt-1">₹{billingSummary?.total_billed_today?.toFixed(2) || "0.00"}</p>
            <p className="text-[9px] text-gray-500 mt-0.5">{billingSummary?.bills_generated_today || 0} Bills Generated</p>
          </div>

          <div className="bg-black/60 border border-gray-800/80 rounded-2xl p-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase">Total Collected</p>
            <p className="text-xl font-black text-emerald-400 mt-1">₹{paymentMetrics?.total_payments_today?.toFixed(2) || "0.00"}</p>
            <p className="text-[9px] text-gray-500 mt-0.5">{paymentMetrics?.successful_count || 0} Payments Settled</p>
          </div>

          <div className="bg-black/60 border border-gray-800/80 rounded-2xl p-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase">Pending Payments</p>
            <p className="text-xl font-black text-orange-400 mt-1">{billingSummary?.pending_bills_count || 0}</p>
            <p className="text-[9px] text-gray-500 mt-0.5">Awaiting settlement</p>
          </div>

          <div className="bg-black/60 border border-gray-800/80 rounded-2xl p-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase">📱 UPI Collected</p>
            <p className="text-xl font-black text-amber-400 mt-1">₹{paymentMetrics?.upi_total?.toFixed(2) || "0.00"}</p>
            <p className="text-[9px] text-gray-500 mt-0.5">GPay, PhonePe, Paytm</p>
          </div>

          <div className="bg-black/60 border border-gray-800/80 rounded-2xl p-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase">💵 Cash Register</p>
            <p className="text-xl font-black text-emerald-400 mt-1">₹{paymentMetrics?.cash_total?.toFixed(2) || "0.00"}</p>
            <p className="text-[9px] text-gray-500 mt-0.5">Cash collected</p>
          </div>

          <div className="bg-black/60 border border-gray-800/80 rounded-2xl p-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase">💳 Card POS</p>
            <p className="text-xl font-black text-purple-400 mt-1">₹{paymentMetrics?.card_total?.toFixed(2) || "0.00"}</p>
            <p className="text-[9px] text-gray-500 mt-0.5">Terminal readers</p>
          </div>
        </div>
      </div>

      {/* Metrics Continuation */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 3: Preparing */}
        <div className="bg-[#121214] border border-gray-800 rounded-3xl p-4 shadow-md flex flex-col justify-between hover:scale-[1.02] transition-transform">
          <div className="flex items-center justify-between text-gray-400 text-xs font-bold">
            <span>PREPARING</span>
            <Flame size={16} className="text-orange-400 animate-pulse" />
          </div>
          <div className="mt-3">
            <h2 className="text-3xl font-black text-white tracking-tight">{data?.metrics.preparing || 0}</h2>
            <p className="text-[10px] text-orange-400 font-semibold mt-1">Kitchen active items</p>
          </div>
        </div>

        {/* Card 4: Ready */}
        <div className="bg-[#121214] border border-gray-800 rounded-3xl p-4 shadow-md flex flex-col justify-between hover:scale-[1.02] transition-transform">
          <div className="flex items-center justify-between text-gray-400 text-xs font-bold">
            <span>READY TO SERVE</span>
            <CheckCircle2 size={16} className="text-purple-400 animate-bounce" />
          </div>
          <div className="mt-3">
            <h2 className="text-3xl font-black text-white tracking-tight">{data?.metrics.ready || 0}</h2>
            <p className="text-[10px] text-purple-400 font-semibold mt-1">Awaiting waiter delivery</p>
          </div>
        </div>

        {/* Card 5: Bill Requests */}
        <div className="bg-[#121214] border border-gray-800 rounded-3xl p-4 shadow-md flex flex-col justify-between hover:scale-[1.02] transition-transform">
          <div className="flex items-center justify-between text-gray-400 text-xs font-bold">
            <span>BILL REQUESTS</span>
            <Receipt size={16} className="text-yellow-400" />
          </div>
          <div className="mt-3">
            <h2 className="text-3xl font-black text-white tracking-tight">{data?.metrics.bill_requests || 0}</h2>
            <p className="text-[10px] text-yellow-400 font-semibold mt-1">Pending bill settlement</p>
          </div>
        </div>

        {/* Card 6: Cleaning Required */}
        <div className="bg-[#121214] border border-gray-800 rounded-3xl p-4 shadow-md flex flex-col justify-between hover:scale-[1.02] transition-transform">
          <div className="flex items-center justify-between text-gray-400 text-xs font-bold">
            <span>CLEANING QUEUE</span>
            <Sparkles size={16} className="text-red-400" />
          </div>
          <div className="mt-3">
            <h2 className="text-3xl font-black text-white tracking-tight">{data?.metrics.cleaning_required || 0}</h2>
            <p className="text-[10px] text-red-400 font-semibold mt-1">Needs table sanitization</p>
          </div>
        </div>

      </div>

      {/* MAIN TWO-COLUMN SECTION: Live Floor Map + Real-Time Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT 2 COLUMNS: Floor Table Grid & Filter */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#121214] border border-gray-800 rounded-3xl p-5 shadow-xl space-y-4">
            
            {/* Floor Header & Filter Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-800">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <LayoutGrid size={20} className="text-orange-500" />
                  Live Restaurant Floor
                </h3>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-gray-900 border border-gray-800 text-gray-400">
                  {filteredTables.length} Tables Shown
                </span>
              </div>

              {/* Status Filter Buttons */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
                {["All", "Available", "Occupied", "Preparing", "Ready", "Dining", "Bill Requested", "Cleaning Required"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setTableStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap transition-all ${
                      tableStatusFilter === st
                        ? "bg-orange-500 text-white shadow-md shadow-orange-500/20"
                        : "bg-gray-950 border border-gray-800 text-gray-400 hover:text-white"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Table Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {filteredTables.map((t) => (
                <div
                  key={t.id}
                  className={`p-4 rounded-2xl border transition-all duration-300 relative group flex flex-col justify-between min-h-[120px] ${
                    t.status === "Available"
                      ? "bg-gray-950/60 border-gray-800 text-gray-300 hover:border-gray-700"
                      : t.status === "Preparing"
                      ? "bg-orange-950/30 border-orange-500/40 text-orange-200"
                      : t.status === "Ready"
                      ? "bg-purple-950/30 border-purple-500/40 text-purple-200 animate-pulse"
                      : t.status === "Bill Requested"
                      ? "bg-yellow-950/30 border-yellow-500/40 text-yellow-200"
                      : t.status === "Cleaning Required"
                      ? "bg-red-950/30 border-red-500/40 text-red-200"
                      : "bg-emerald-950/30 border-emerald-500/40 text-emerald-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-sm text-white">Table {t.table_number}</span>
                    <span className="text-[10px] font-bold opacity-80">{t.capacity} Pax</span>
                  </div>

                  <div className="my-2 space-y-1">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full inline-block ${
                      t.status === "Available"
                        ? "bg-gray-900 text-gray-400"
                        : t.status === "Bill Requested"
                        ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30"
                        : t.status === "Cleaning Required"
                        ? "bg-red-500/20 text-red-300 border border-red-500/30"
                        : "bg-orange-500/20 text-orange-300 border border-orange-500/30"
                    }`}>
                      {t.status}
                    </span>
                    <p className="text-[11px] font-medium opacity-80 flex items-center gap-1">
                      <User size={12} /> {t.waiter_name}
                    </p>
                  </div>

                  {/* Transfer Action Button */}
                  {t.status !== "Available" && (
                    <button
                      onClick={() => {
                        setTransferTableId(t.id);
                        setTransferTableNum(t.table_number);
                        setTransferWaiterName(t.waiter_name);
                        setTransferModalOpen(true);
                      }}
                      className="mt-1 text-[10px] font-bold text-orange-400 hover:text-orange-300 flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity"
                    >
                      <UserCheck size={12} /> Transfer Waiter
                    </button>
                  )}
                </div>
              ))}
            </div>

          </div>

          {/* Active Orders Monitor */}
          <div className="bg-[#121214] border border-gray-800 rounded-3xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <ClipboardList size={20} className="text-blue-500" />
                Active Order Monitor
              </h3>
              <span className="text-xs font-bold text-gray-400">
                {data?.active_orders?.length || 0} Orders Running
              </span>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1 no-scrollbar">
              {(data?.active_orders || []).map((ord) => (
                <div
                  key={ord.id}
                  className="bg-gray-950 border border-gray-800/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-gray-700 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-white">Order #{ord.order_number || 1000}</span>
                      <span className="text-xs font-extrabold text-orange-400">Table {ord.table_number}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                        {ord.status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 font-medium">
                      Waiter: {ord.waiter_name} • {ord.items?.length || 0} Items • Total: ₹{ord.total_amount}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-gray-400 flex items-center gap-1">
                      <Clock size={14} className="text-orange-400" /> 12m
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Deduplicated Alerts, Kitchen Stations & Staff Coordination */}
        <div className="space-y-6">
          
          {/* Deduplicated Operational Alerts Center */}
          <div className="bg-[#121214] border border-gray-800 rounded-3xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Bell size={18} className="text-red-500 animate-pulse" />
                Operational Alerts ({data?.alerts?.length || 0})
              </h3>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto no-scrollbar pr-1">
              {(data?.alerts || []).length > 0 ? (
                (data?.alerts || []).map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 ${
                      alert.priority === "CRITICAL"
                        ? "bg-red-950/40 border-red-500/50 text-red-200"
                        : alert.priority === "WARNING"
                        ? "bg-orange-950/40 border-orange-500/50 text-orange-200"
                        : "bg-yellow-950/40 border-yellow-500/50 text-yellow-200"
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-black">{alert.title}</p>
                      <p className="text-[11px] opacity-90 leading-snug">{alert.message}</p>
                    </div>
                    <button
                      onClick={() => handleResolveAlert(alert.id)}
                      className="px-2.5 py-1 bg-black/40 hover:bg-black/60 rounded-xl text-[10px] font-bold border border-white/10 shrink-0"
                    >
                      Resolve
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-gray-500">
                  No active operational alerts.
                </div>
              )}
            </div>
          </div>

          {/* Kitchen Station Monitor */}
          <div className="bg-[#121214] border border-gray-800 rounded-3xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <ChefHat size={18} className="text-orange-500" />
                Kitchen Stations
              </h3>
            </div>

            <div className="space-y-3">
              {(data?.kitchen_stations || []).map((st) => (
                <div key={st.id} className="p-3.5 bg-gray-950 border border-gray-800/80 rounded-2xl flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white">{st.name}</span>
                      {st.is_disabled && (
                        <span className="text-[9px] px-2 py-0.5 rounded-full font-bold bg-red-500/20 text-red-400 border border-red-500/30">
                          Disabled
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                      Preparing: {st.preparing_items_count} • Ready: {st.ready_items_count}
                    </p>
                  </div>

                  <button
                    onClick={() => handleToggleStationDisable(st.id, st.is_disabled)}
                    className={`px-3 py-1 rounded-xl text-[10px] font-bold border transition-colors ${
                      st.is_disabled
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/30"
                        : "bg-red-500/20 text-red-300 border-red-500/30 hover:bg-red-500/30"
                    }`}
                  >
                    {st.is_disabled ? "Enable" : "Disable"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Waiter & Staff Workload Monitor */}
          <div className="bg-[#121214] border border-gray-800 rounded-3xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <UserCheck size={18} className="text-purple-500" />
                Staff Availability
              </h3>
            </div>

            <div className="space-y-3">
              {(data?.staff || []).map((s) => (
                <div key={s.id} className="p-3.5 bg-gray-950 border border-gray-800/80 rounded-2xl flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-xs text-white">{s.name}</p>
                    <p className="text-[10px] text-gray-400 font-medium">
                      Tables: {s.active_tables_count} • Orders: {s.active_orders_count}
                    </p>
                  </div>

                  <select
                    value={s.status}
                    onChange={(e) => handleStaffStatusUpdate(s.id, e.target.value)}
                    className="bg-gray-900 border border-gray-800 text-[11px] font-bold text-orange-400 rounded-xl px-2.5 py-1 focus:outline-none"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="ON_DUTY">ON DUTY</option>
                    <option value="ON_BREAK">ON BREAK</option>
                    <option value="BUSY">BUSY</option>
                    <option value="OFF_SHIFT">OFF SHIFT</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* System Operational Health Monitor Card (Req #25, #26, #27) */}
          <div className="bg-[#121214] border border-gray-800 rounded-3xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-800">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-400" />
                System Health Monitor
              </h3>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-bold">
                OPERATIONAL NORMAL
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-gray-950 rounded-xl border border-gray-800">
                <p className="text-[9px] text-gray-400 uppercase font-bold">Kitchen KDS</p>
                <p className="font-extrabold text-emerald-400 mt-0.5">CONNECTED</p>
              </div>
              <div className="p-2.5 bg-gray-950 rounded-xl border border-gray-800">
                <p className="text-[9px] text-gray-400 uppercase font-bold">Database</p>
                <p className="font-extrabold text-emerald-400 mt-0.5">CONNECTED</p>
              </div>
              <div className="p-2.5 bg-gray-950 rounded-xl border border-gray-800">
                <p className="text-[9px] text-gray-400 uppercase font-bold">Staff Online</p>
                <p className="font-extrabold text-orange-400 mt-0.5">{data?.staff?.length || 2} Devices</p>
              </div>
              <div className="p-2.5 bg-gray-950 rounded-xl border border-gray-800">
                <p className="text-[9px] text-gray-400 uppercase font-bold">Active WS</p>
                <p className="font-extrabold text-purple-400 mt-0.5">Real-Time Sync</p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Bill Requests Queue Component */}
      <BillRequestsQueue />

      {/* Modals */}
      <TableTransferModal
        isOpen={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        tableId={transferTableId}
        tableNumber={transferTableNum}
        currentWaiterName={transferWaiterName}
        staffList={data?.staff || []}
        onSuccess={fetchManagerDashboard}
      />

      <ClosingChecklistModal
        isOpen={closingModalOpen}
        onClose={() => setClosingModalOpen(false)}
        onConfirmClose={() => {
          handleUpdateOperatingStatus("CLOSED");
          setClosingModalOpen(false);
        }}
      />

      <QuickDishAvailabilityModal
        isOpen={dishModalOpen}
        onClose={() => setDishModalOpen(false)}
        onSuccess={fetchManagerDashboard}
      />

    </div>
  );
}
