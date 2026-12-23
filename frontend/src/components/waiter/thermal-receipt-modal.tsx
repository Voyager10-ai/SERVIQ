"use client";

import { useRef, useState } from "react";
import { X, Printer, CheckCircle2, Sparkles, QrCode, MessageCircle, Send, Smartphone, Loader2 } from "lucide-react";
import { Table, Order } from "@/types";
import api from "@/lib/api";

import { useRouter } from "next/navigation";

interface ThermalReceiptModalProps {
  table: Table | null;
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  restaurantName?: string;
  currency?: string;
}

export function ThermalReceiptModal({
  table,
  order,
  isOpen,
  onClose,
  restaurantName = "ServIQ Fine Dining",
  currency = "₹",
}: ThermalReceiptModalProps) {
  const router = useRouter();
  const receiptRef = useRef<HTMLDivElement>(null);

  const [phone, setPhone] = useState("");
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [whatsAppSuccess, setWhatsAppSuccess] = useState("");

  if (!isOpen || !table || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleSendWhatsApp = async () => {
    if (!phone || sendingWhatsApp) return;
    setSendingWhatsApp(true);
    setWhatsAppSuccess("");

    try {
      const res = await api.post(`/orders/${order.id}/send-whatsapp`, {
        phone: phone.trim()
      });

      // Open WhatsApp deep-link in new tab
      if (res.data.whatsapp_url) {
        window.open(res.data.whatsapp_url, "_blank");
      }
      onClose();
      if (typeof window !== "undefined") {
        window.location.reload();
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const subtotal = order.subtotal || Math.round(order.total_amount / 1.05);
  const totalTax = order.tax_amount || Math.round(subtotal * 0.05);
  const cgst = (totalTax / 2).toFixed(2);
  const sgst = (totalTax / 2).toFixed(2);
  const grandTotal = order.total_amount;

  const billNo = `INV-${new Date().getFullYear()}-${order.id.slice(0, 6).toUpperCase()}`;
  const formattedDate = new Date(order.created_at || Date.now()).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return (
    <div className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#121214] text-white border border-gray-800 rounded-3xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden shadow-2xl relative">
        
        {/* Modal Action Header */}
        <div className="bg-gradient-to-r from-gray-900 via-black to-gray-900 p-4 border-b border-gray-800 flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-black text-sm text-white flex items-center gap-2">
              <Printer size={18} className="text-orange-400" />
              <span>Official Thermal Receipt Printer</span>
            </h3>
            <p className="text-[10px] text-gray-400">Real-life 80mm POS Thermal Receipt & WhatsApp Dispatch</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Paper Receipt Preview Scroll Body */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-950 flex justify-center no-scrollbar">
          
          {/* Printable Thermal Receipt Card (80mm Paper Structure) */}
          <div
            ref={receiptRef}
            className="thermal-receipt-print-area bg-white text-black font-mono text-[11px] leading-tight p-4 w-[290px] shadow-2xl rounded-sm border border-gray-300 select-text"
            style={{ fontFamily: "'Courier New', Courier, monospace" }}
          >
            
            {/* Logo / Header */}
            <div className="text-center space-y-1 pb-2">
              <div className="text-base font-black tracking-widest uppercase border-b-2 border-black pb-1">
                {restaurantName}
              </div>
              <p className="text-[10px] font-semibold">104 Grand Culinary Avenue, Metro City</p>
              <p className="text-[10px] font-semibold">Ph: +91 98765 43210 • info@serviq.com</p>
              <p className="text-[9px]">GSTIN: 27AAAAA0000A1Z5 | FSSAI: 11521000001234</p>
            </div>

            <div className="text-center font-bold text-xs py-1 border-t border-b border-dashed border-black uppercase">
              *** TAX INVOICE / OFFICIAL BILL ***
            </div>

            {/* Invoice Info */}
            <div className="py-2 text-[10px] space-y-0.5 border-b border-dashed border-black">
              <div className="flex justify-between">
                <span>Bill No: <b>{billNo}</b></span>
                <span>Table: <b>Table {table.table_number}</b></span>
              </div>
              <div className="flex justify-between">
                <span>Date: <b>{formattedDate}</b></span>
                <span>Guests: <b>{table.capacity}</b></span>
              </div>
              <div className="flex justify-between">
                <span>Waiter: <b>{order.waiter_name || "Staff"}</b></span>
                <span>Type: <b>Dine-In</b></span>
              </div>
            </div>

            {/* Table Items Header */}
            <div className="py-1 font-bold text-[10px] flex justify-between border-b border-black">
              <span className="w-8">QTY</span>
              <span className="flex-1 text-left px-1">ITEM DESCRIPTION</span>
              <span className="w-12 text-right">RATE</span>
              <span className="w-14 text-right">AMT</span>
            </div>

            {/* Items List */}
            <div className="py-1.5 space-y-1.5 border-b border-dashed border-black">
              {order.items.map((item, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="flex justify-between items-start text-[10px]">
                    <span className="w-8 font-bold text-center">{item.quantity}</span>
                    <span className="flex-1 text-left px-1 font-bold uppercase truncate">{item.dish_name}</span>
                    <span className="w-12 text-right">{item.unit_price}</span>
                    <span className="w-14 text-right font-bold">{item.subtotal.toFixed(2)}</span>
                  </div>
                  {item.special_instructions && (
                    <div className="pl-9 text-[9px] text-gray-700 italic">
                      * Note: {item.special_instructions}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Financial Calculations */}
            <div className="py-2 text-[10px] space-y-1 border-b border-dashed border-black">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{currency}{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[9px]">
                <span>CGST @ 2.5%:</span>
                <span>{currency}{cgst}</span>
              </div>
              <div className="flex justify-between text-[9px]">
                <span>SGST @ 2.5%:</span>
                <span>{currency}{sgst}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Taxes (5%):</span>
                <span>{currency}{totalTax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[9px]">
                <span>Round Off:</span>
                <span>{currency}0.00</span>
              </div>
            </div>

            {/* Grand Total */}
            <div className="py-2 border-b-2 border-black flex justify-between items-center text-xs font-black">
              <span>GRAND TOTAL:</span>
              <span className="text-sm">{currency}{grandTotal.toFixed(2)}</span>
            </div>

            {/* Payment & QR Section */}
            <div className="py-3 text-center space-y-2">
              <p className="text-[9px] font-bold uppercase tracking-wider">Scan QR Code to Pay Digital Bill</p>

              {/* UPI QR Visual Code */}
              <div className="w-24 h-24 mx-auto bg-black p-1.5 rounded-lg flex items-center justify-center">
                <div className="w-full h-full bg-white p-1 flex items-center justify-center">
                  <QrCode size={70} className="text-black" />
                </div>
              </div>
              <p className="text-[8px] font-semibold">Accepted via GPay / PhonePe / Paytm / UPI</p>

              {/* Fake Thermal Barcode */}
              <div className="pt-1 flex flex-col items-center">
                <div className="h-6 w-48 bg-gradient-to-r from-black via-gray-900 to-black opacity-80" style={{
                  backgroundImage: "repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px, #000 4px, #000 7px, #fff 7px, #fff 8px)"
                }} />
                <span className="text-[8px] tracking-widest mt-0.5">{billNo}</span>
              </div>

              <div className="pt-2 border-t border-dashed border-black font-bold text-[9px] uppercase space-y-0.5">
                <p>*** THANK YOU FOR DINING WITH US ***</p>
                <p>PLEASE VISIT AGAIN!</p>
                <p className="text-[8px] font-normal tracking-tight text-gray-700 mt-1">
                  Powered by ServIQ Restaurant OS
                </p>
              </div>
            </div>

          </div>

        </div>

        {/* Footer WhatsApp Dispatch & Hardware Print Actions */}
        <div className="p-3 bg-gray-950 border-t border-gray-800 space-y-2.5 shrink-0">
          
          {/* WhatsApp Customer Phone Panel */}
          <div className="bg-emerald-950/40 border border-emerald-800/60 p-2.5 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <MessageCircle size={14} /> Send Bill to Customer WhatsApp
              </span>
              <span className="text-[10px] text-gray-400 font-semibold">+91 India</span>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Smartphone size={14} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="tel"
                  placeholder="Enter 10-digit Customer Mobile..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={10}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-gray-500 outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="button"
                onClick={handleSendWhatsApp}
                disabled={!phone.trim() || sendingWhatsApp}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1 shrink-0"
              >
                {sendingWhatsApp ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                <span>Send</span>
              </button>
            </div>

            {whatsAppSuccess && (
              <p className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 size={12} /> {whatsAppSuccess}
              </p>
            )}
          </div>

          <button
            onClick={handlePrint}
            className="w-full py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-black shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95"
          >
            <Printer size={16} />
            <span>Print Official Receipt (80mm POS Printer)</span>
          </button>
        </div>

      </div>
    </div>
  );
}
