"use client";

import { useState } from "react";
import { X, Clock, CheckCircle2, AlertCircle, ShoppingBag, Receipt, ChevronRight, User, Utensils, Printer, Zap, Loader2, MessageCircle, FileText } from "lucide-react";
import { Table, Order } from "@/types";
import api from "@/lib/api";
import { ThermalReceiptModal } from "@/components/waiter/thermal-receipt-modal";

interface TableOrderDetailsModalProps {
  table: Table | null;
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onOpenTakeOrder: (table: Table) => void;
  onRequestBill?: (table: Table) => void;
}

export function TableOrderDetailsModal({
  table,
  order,
  isOpen,
  onClose,
  onRefresh,
  onOpenTakeOrder,
  onRequestBill,
}: TableOrderDetailsModalProps) {
  const [updating, setUpdating] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [customerPhone, setCustomerPhone] = useState("");
  const [autoDispatching, setAutoDispatching] = useState(false);
  const [autoStatus, setAutoStatus] = useState<{ msg: string; pdfUrl?: string; whatsappUrl?: string } | null>(null);

  if (!isOpen || !table) return null;

  const handleUpdateStatus = async (newStatus: string) => {
    if (!order || updating) return;
    setUpdating(true);
    try {
      if (newStatus === "Bill Requested" && order.session_id) {
        await api.post(`/table-sessions/${order.session_id}/request-bill`);
      } else {
        await api.patch(`/orders/${order.id}/status`, {
          status: newStatus,
          event_note: `Status updated by Waiter to ${newStatus}.`
        });
      }
      onRefresh();
    } catch (err: any) {
      if (err.response?.data?.detail) {
        const det = err.response.data.detail;
        alert(typeof det === "object" ? det.message : det);
      } else {
        alert("Failed to update status.");
      }
    } finally {
      setUpdating(false);
    }
  };

  const handle1ClickAutoDispatch = async () => {
    if (!order || autoDispatching) return;
    const targetPhone = customerPhone.trim() || prompt("Enter Customer 10-digit Mobile Number for WhatsApp Bill:") || "";
    if (!targetPhone) return;

    setAutoDispatching(true);
    setAutoStatus(null);
    try {
      const res = await api.post(`/orders/${order.id}/auto-dispatch`, {
        phone: targetPhone
      });

      // Auto-launch WhatsApp Web/App window
      if (res.data.whatsapp_url) {
        window.open(res.data.whatsapp_url, "_blank");
      }

      onClose();
      if (typeof window !== "undefined") {
        window.location.reload();
      }
    } catch (err: any) {
      alert("Failed to auto-dispatch bill PDF.");
    } finally {
      setAutoDispatching(false);
    }
  };

  const handleServeItem = async (itemId: string) => {
    if (!order || updating) return;
    setUpdating(true);
    try {
      await api.post(`/orders/${order.id}/items/${itemId}/serve`);
      onRefresh();
    } catch (err: any) {
      console.error("Failed to serve item:", err);
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Available":
        return <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 px-2.5 py-1 rounded-full text-xs font-bold">🟢 Available</span>;
      case "Waiting for Order":
        return <span className="bg-blue-950 text-blue-400 border border-blue-800 px-2.5 py-1 rounded-full text-xs font-bold">🔵 Waiting for Order</span>;
      case "Order Confirmed":
        return <span className="bg-indigo-950 text-indigo-400 border border-indigo-800 px-2.5 py-1 rounded-full text-xs font-bold">🟣 Order Confirmed</span>;
      case "Preparing":
        return <span className="bg-orange-950 text-orange-400 border border-orange-800 px-2.5 py-1 rounded-full text-xs font-bold animate-pulse">🟠 Preparing in Kitchen</span>;
      case "Ready":
        return <span className="bg-purple-950 text-purple-400 border border-purple-800 px-2.5 py-1 rounded-full text-xs font-bold animate-bounce">🟣 Ready to Serve</span>;
      case "Serving":
      case "Dining":
        return <span className="bg-teal-950 text-teal-400 border border-teal-800 px-2.5 py-1 rounded-full text-xs font-bold">🟢 Diners Eating</span>;
      case "Bill Requested":
        return <span className="bg-yellow-950 text-yellow-400 border border-yellow-800 px-2.5 py-1 rounded-full text-xs font-bold">🟡 Bill Requested</span>;
      case "Completed":
        return <span className="bg-gray-900 text-gray-400 border border-gray-800 px-2.5 py-1 rounded-full text-xs font-bold">⚪ Completed</span>;
      case "Cleaning Required":
        return <span className="bg-red-950 text-red-400 border border-red-800 px-2.5 py-1 rounded-full text-xs font-bold">🔴 Cleaning Required</span>;
      default:
        return <span className="bg-gray-900 text-gray-400 px-2.5 py-1 rounded-full text-xs font-bold">{status}</span>;
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-4 animate-fade-in">
        <div className="bg-[#121214] text-white border border-gray-800 rounded-3xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl relative">
          
          {/* Header */}
          <div className="bg-gradient-to-r from-gray-900 via-black to-gray-900 p-4 border-b border-gray-800 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base text-white">Table {table.table_number} Details</h3>
                {getStatusBadge(order ? order.status : table.status)}
              </div>
              <p className="text-xs text-gray-400 mt-0.5">Capacity: {table.capacity} Diners • Main Dining Floor</p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Modal Scroll Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
            
            {/* Assigned Waiter & Timing Card */}
            <div className="bg-black/60 border border-gray-800 rounded-2xl p-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-0.5">Assigned Waiter</span>
                <p className="font-bold text-white flex items-center gap-1.5">
                  <User size={14} className="text-orange-400" /> {order ? order.waiter_name : "Unassigned"}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-0.5">Seated Time</span>
                <p className="font-bold text-gray-300 flex items-center gap-1.5">
                  <Clock size={14} className="text-amber-400" /> {order ? new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Just Seated"}
                </p>
              </div>
            </div>

            {/* Active Order Items */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase text-gray-400 tracking-wider">Current Order Items</h4>
              {order && order.items.length > 0 ? (
                <div className="bg-black/60 border border-gray-800 rounded-2xl p-3 space-y-2">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-xs border-b border-gray-800/60 pb-2 last:border-b-0 last:pb-0">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{item.dish_name}</span>
                          <span className="text-orange-400 font-extrabold">x{item.quantity}</span>
                          <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                            item.status === "Ready"
                              ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                              : item.status === "Served"
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              : "bg-gray-800 text-gray-400"
                          }`}>
                            {item.status || "Pending"}
                          </span>
                        </div>
                        {item.special_instructions && (
                          <p className="text-[10px] text-amber-400 mt-0.5">Note: {item.special_instructions}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {item.status === "Ready" && (
                          <button
                            onClick={() => handleServeItem(item.id)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-extrabold transition-all active:scale-95 flex items-center gap-1"
                          >
                            <CheckCircle2 size={12} /> Serve
                          </button>
                        )}
                        <span className="font-black text-orange-400">₹{item.subtotal}</span>
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 flex justify-between items-center text-xs font-black text-white border-t border-gray-800">
                    <span>Total Amount (incl. Tax)</span>
                    <span className="text-sm text-orange-400">₹{order.total_amount}</span>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6 text-center space-y-2">
                  <Utensils size={28} className="mx-auto text-gray-600" />
                  <p className="text-xs font-bold text-gray-400">No active order items recorded for this table.</p>
                  <button
                    onClick={() => {
                      onClose();
                      onOpenTakeOrder(table);
                    }}
                    className="px-4 py-2 bg-orange-500 text-white font-bold text-xs rounded-xl shadow-md mt-2"
                  >
                    + Take Order Now
                  </button>
                </div>
              )}
            </div>

            {/* Auto Dispatch Status Alert */}
            {autoStatus && (
              <div className="bg-emerald-950/80 border border-emerald-500/50 p-3 rounded-2xl space-y-1.5 text-xs text-emerald-300">
                <p className="font-extrabold flex items-center gap-1.5">
                  <CheckCircle2 size={16} className="text-emerald-400" /> {autoStatus.msg}
                </p>
                <div className="flex items-center gap-3 pt-1 flex-wrap">
                  {autoStatus.whatsappUrl && (
                    <a
                      href={autoStatus.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-extrabold text-[11px] flex items-center gap-1 shadow-md shrink-0"
                    >
                      <MessageCircle size={12} /> Send via WhatsApp App / Web
                    </a>
                  )}
                  {autoStatus.pdfUrl && (
                    <a
                      href={`http://localhost:8000${autoStatus.pdfUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="underline text-[11px] font-bold text-emerald-200 hover:text-white flex items-center gap-1"
                    >
                      <FileText size={12} /> Download PDF
                    </a>
                  )}
                </div>
              </div>
            )}

          </div>

          {/* Footer Actions */}
          <div className="p-3 bg-gray-950 border-t border-gray-800 flex flex-col gap-2">
            {order ? (
              <>
                <div className="flex gap-2 w-full">
                  <button
                    onClick={() => {
                      onClose();
                      onOpenTakeOrder(table);
                    }}
                    className="flex-1 py-2.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-white rounded-xl text-xs font-bold"
                  >
                    Edit / Add Items
                  </button>

                  {order.status === "Bill Requested" || table.status === "Bill Requested" ? (
                    <button
                      onClick={() => {
                        onClose();
                        if (onRequestBill) onRequestBill(table);
                      }}
                      className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Receipt size={14} /> 💳 Process Payment & Settle Bill
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUpdateStatus("Bill Requested")}
                      disabled={updating}
                      className="flex-1 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-black font-black text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Receipt size={14} /> Request Bill
                    </button>
                  )}
                </div>

                {/* Customer Phone Input Field for WhatsApp Bill */}
                <div className="bg-emerald-950/40 border border-emerald-800/60 p-2 rounded-2xl space-y-1.5">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Customer WhatsApp Mobile</span>
                    <span className="text-[10px] text-gray-400 font-semibold">+91 India</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      placeholder="Enter 10-digit Customer Phone..."
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      maxLength={10}
                      className="flex-1 bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-xs text-white placeholder:text-gray-500 outline-none focus:border-emerald-500 font-medium"
                    />
                    <button
                      onClick={handle1ClickAutoDispatch}
                      disabled={autoDispatching}
                      className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl text-xs font-black shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5 shrink-0 transition-transform active:scale-95 disabled:opacity-50"
                    >
                      {autoDispatching ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} className="text-yellow-300" />}
                      <span>⚡ Send Bill</span>
                    </button>
                  </div>
                </div>

                {/* Print Official POS Thermal Receipt */}
                <button
                  onClick={() => setIsReceiptOpen(true)}
                  className="w-full py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-black shadow-lg flex items-center justify-center gap-2"
                >
                  <Printer size={16} /> Print POS Thermal Receipt (80mm)
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  onClose();
                  onOpenTakeOrder(table);
                }}
                className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl text-xs font-black shadow-lg"
              >
                + Create New Order
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Official Thermal Receipt Printer Modal */}
      <ThermalReceiptModal
        table={table}
        order={order}
        isOpen={isReceiptOpen}
        onClose={() => {
          setIsReceiptOpen(false);
          onClose();
        }}
      />
    </>
  );
}
