"use client";

import { useEffect, useState } from "react";
import {
  X,
  Receipt,
  Printer,
  CheckCircle2,
  Loader2,
  Utensils,
  Tag,
  Percent,
  DollarSign,
  AlertCircle,
  FileText,
  QrCode,
  CreditCard,
  Banknote,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Download,
  Eye,
  Scissors
} from "lucide-react";
import { Table, BillPreviewData, Bill, Payment } from "@/types";
import api from "@/lib/api";
import { QRCodeSVG } from "qrcode.react";

interface TableBillingModalProps {
  isOpen: boolean;
  onClose: () => void;
  table: Table | null;
  onSuccess: () => void;
}

type PaymentTab = "UPI" | "CASH" | "CARD";

export function TableBillingModal({ isOpen, onClose, table, onSuccess }: TableBillingModalProps) {
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [generatingBill, setGeneratingBill] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [showPosSlip, setShowPosSlip] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [preview, setPreview] = useState<BillPreviewData | null>(null);
  const [generatedBill, setGeneratedBill] = useState<Bill | null>(null);

  // Billing Controls
  const [discountType, setDiscountType] = useState<"NONE" | "PERCENTAGE" | "FIXED_AMOUNT">("NONE");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [discountReason, setDiscountReason] = useState<string>("");
  const [serviceChargeRate, setServiceChargeRate] = useState<number>(0);
  const [overrideUnresolved, setOverrideUnresolved] = useState<boolean>(false);

  // Payment Controls
  const [activePaymentTab, setActivePaymentTab] = useState<PaymentTab>("UPI");
  const [cashReceived, setCashReceived] = useState<number | "">("");
  const [upiQrPayload, setUpiQrPayload] = useState<string | null>(null);
  const [activePayment, setActivePayment] = useState<Payment | null>(null);
  const [paymentSuccessData, setPaymentSuccessData] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen && table) {
      setGeneratedBill(null);
      setActivePayment(null);
      setPaymentSuccessData(null);
      setUpiQrPayload(null);
      setShowPosSlip(false);
      setDiscountType("NONE");
      setDiscountValue(0);
      setDiscountReason("");
      setServiceChargeRate(0);
      setOverrideUnresolved(false);
      setCashReceived("");
      setErrorMsg("");
      fetchActiveSession();
    }
  }, [isOpen, table]);

  const fetchActiveSession = async () => {
    if (!table) return;
    setLoadingPreview(true);
    setErrorMsg("");
    try {
      const res = await api.get(`/table-sessions/tables/${table.id}`);
      let sessId = res.data.session?.id;
      if (!sessId) {
        const openRes = await api.post(`/table-sessions/tables/${table.id}/open`, { guest_count: table.capacity || 2 });
        sessId = openRes.data.session?.id;
      }
      if (sessId) {
        setSessionId(sessId);
        fetchPreview(sessId);
      } else {
        setErrorMsg("No active session found for this table.");
        setLoadingPreview(false);
      }
    } catch (err: any) {
      console.error("Failed to load active session", err);
      setErrorMsg(err.response?.data?.detail || "Failed to load table session.");
      setLoadingPreview(false);
    }
  };

  const fetchPreview = async (sessId: string) => {
    setLoadingPreview(true);
    setErrorMsg("");
    try {
      const res = await api.post("/billing/preview", {
        session_id: sessId,
        discount_type: discountType,
        discount_value: discountValue,
        discount_reason: discountReason,
        service_charge_rate: serviceChargeRate,
        allow_unresolved_override: overrideUnresolved,
      });
      setPreview(res.data.preview);
    } catch (err: any) {
      console.error("Failed to fetch bill preview", err);
      const detail = err.response?.data?.detail;
      if (typeof detail === "object" && detail?.message) {
        setErrorMsg(detail.message);
      } else {
        setErrorMsg(typeof detail === "string" ? detail : "Failed to calculate bill preview.");
      }
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleGenerateBill = async (autoSettleCash = false) => {
    if (!sessionId) return;
    setGeneratingBill(true);
    setErrorMsg("");
    try {
      const res = await api.post("/billing/bills", {
        session_id: sessionId,
        discount_type: discountType,
        discount_value: discountValue,
        discount_reason: discountReason,
        service_charge_rate: serviceChargeRate,
        allow_unresolved_override: overrideUnresolved,
      });

      const billData: Bill = res.data.bill;
      setGeneratedBill(billData);
      setCashReceived(billData.grand_total);
      
      if (autoSettleCash) {
        // Immediately record cash payment to set status to PAID
        const cashRes = await api.post("/payments/cash", {
          bill_id: billData.id,
          cash_received: billData.grand_total,
        });
        setPaymentSuccessData(cashRes.data);
        onSuccess();
      } else {
        // Auto-initiate UPI payload for convenience
        initiateUPIPayment(billData.id);
      }
    } catch (err: any) {
      console.error("Failed to generate bill", err);
      setErrorMsg(err.response?.data?.detail || "Failed to generate bill.");
    } finally {
      setGeneratingBill(false);
    }
  };

  const initiateUPIPayment = async (billId: string) => {
    try {
      const res = await api.post("/payments/upi", { bill_id: billId });
      setUpiQrPayload(res.data.upi?.qr_payload || null);
      setActivePayment(res.data.payment);
    } catch (e) {
      console.error("Failed to initiate UPI payload", e);
    }
  };

  // Download Official PDF Bill
  const handleDownloadPdf = async () => {
    if (!generatedBill) return;
    setDownloadingPdf(true);
    setErrorMsg("");
    try {
      const res = await api.get(`/billing/bills/${generatedBill.id}/pdf`);
      if (res.data.pdf_url) {
        window.open(`http://localhost:8000${res.data.pdf_url}`, "_blank");
      }
    } catch (err: any) {
      console.error("Failed to download PDF bill", err);
      setErrorMsg(err.response?.data?.detail || "Failed to generate PDF bill document.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Process Cash Payment
  const handleSettleCashPayment = async () => {
    if (!generatedBill) return;
    const numCash = typeof cashReceived === "number" ? cashReceived : parseFloat(cashReceived as string) || 0;
    if (numCash < generatedBill.grand_total) {
      setErrorMsg(`Insufficient cash received (Required: ₹${generatedBill.grand_total.toFixed(2)}).`);
      return;
    }

    setProcessingPayment(true);
    setErrorMsg("");
    try {
      const res = await api.post("/payments/cash", {
        bill_id: generatedBill.id,
        cash_received: numCash,
      });

      setPaymentSuccessData(res.data);
      onSuccess();
    } catch (err: any) {
      console.error("Cash payment failed", err);
      setErrorMsg(err.response?.data?.detail || "Cash payment failed.");
    } finally {
      setProcessingPayment(false);
    }
  };

  // Process UPI / Card Verification
  const handleVerifyPayment = async () => {
    if (!generatedBill) return;
    setProcessingPayment(true);
    setErrorMsg("");
    try {
      if (activePaymentTab === "UPI") {
        if (activePayment) {
          const res = await api.post(`/payments/${activePayment.id}/verify`);
          setPaymentSuccessData(res.data);
          onSuccess();
        } else {
          const upiRes = await api.post("/payments/upi", { bill_id: generatedBill.id });
          const verRes = await api.post(`/payments/${upiRes.data.payment.id}/verify`);
          setPaymentSuccessData(verRes.data);
          onSuccess();
        }
      } else if (activePaymentTab === "CARD") {
        const cardRes = await api.post("/payments/card", { bill_id: generatedBill.id });
        const verRes = await api.post(`/payments/${cardRes.data.payment.id}/verify`);
        setPaymentSuccessData(verRes.data);
        onSuccess();
      }
    } catch (err: any) {
      console.error("Payment verification failed", err);
      setErrorMsg(err.response?.data?.detail || "Payment verification failed.");
    } finally {
      setProcessingPayment(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  if (!isOpen || !table) return null;

  const symbol = "₹"; // All currency strictly in INR (₹)
  const numCash = typeof cashReceived === "number" ? cashReceived : parseFloat(cashReceived as string) || 0;
  const changeGiven = generatedBill ? Math.max(0, roundTwo(numCash - generatedBill.grand_total)) : 0;

  function roundTwo(val: number) {
    return Math.round(val * 100) / 100;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#141414] text-white border border-gray-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl animate-bento-appear flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-800 shrink-0 bg-gradient-to-r from-orange-950/40 via-amber-950/30 to-black">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center font-black shadow-lg shadow-orange-500/20">
              <Receipt size={22} />
            </div>
            <div>
              <h3 className="text-lg font-black flex items-center gap-2">
                Table {table.table_number} Billing & POS Invoice
                {generatedBill && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                    {generatedBill.bill_number}
                  </span>
                )}
              </h3>
              <p className="text-xs text-gray-400 font-medium">
                {preview ? `Guests: ${preview.guest_count} • Waiter: ${preview.waiter_name}` : `Capacity: ${table.capacity} Seater`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {generatedBill && (
              <button
                type="button"
                onClick={() => setShowPosSlip(!showPosSlip)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  showPosSlip
                    ? "bg-amber-500 text-black font-black shadow-md shadow-amber-500/20"
                    : "bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
                }`}
              >
                <Eye size={14} /> {showPosSlip ? "Standard View" : "Thermal POS Slip"}
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 no-scrollbar">
          
          {errorMsg && (
            <div className="bg-red-950/40 border border-red-800/60 p-3.5 rounded-2xl flex items-start gap-2.5 text-red-300 text-xs font-bold shadow-lg">
              <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p>{errorMsg}</p>
                {errorMsg.includes("active/preparing") && (
                  <button
                    onClick={() => {
                      setOverrideUnresolved(true);
                      if (sessionId) fetchPreview(sessionId);
                    }}
                    className="underline text-orange-400 hover:text-orange-300 text-[11px] block"
                  >
                    Click to apply Manager Override & continue billing
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ATTRACTIVE THERMAL POS RECEIPT SLIP VIEW */}
          {showPosSlip && generatedBill ? (
            <div className="bg-white text-black font-mono p-6 rounded-2xl shadow-2xl max-w-sm mx-auto space-y-4 border border-gray-300 relative text-xs leading-relaxed animate-fade-in">
              <div className="text-center space-y-1 border-b border-dashed border-gray-400 pb-3">
                <h2 className="text-base font-black tracking-tighter uppercase">SERVIQ FINE DINING</h2>
                <p className="text-[10px] text-gray-600">104 Grand Culinary Avenue, Metro City</p>
                <p className="text-[10px] text-gray-600">Ph: +91 98765 43210 • GSTIN: 27AAAAA0000A1Z5</p>
                <div className="pt-1 flex justify-between text-[10px] text-gray-700 font-bold border-t border-gray-200 mt-2">
                  <span>Bill: {generatedBill.bill_number}</span>
                  <span>Table {table.table_number}</span>
                </div>
                <div className="flex justify-between text-[10px] text-gray-500">
                  <span>Date: {new Date(generatedBill.created_at).toLocaleDateString()}</span>
                  <span>Time: {new Date(generatedBill.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-1.5 border-b border-dashed border-gray-400 pb-3 text-[11px]">
                <div className="flex justify-between font-black text-[10px] text-gray-500 uppercase border-b border-gray-200 pb-1">
                  <span className="w-8">QTY</span>
                  <span className="flex-1">ITEM</span>
                  <span className="w-16 text-right">PRICE (₹)</span>
                  <span className="w-16 text-right">AMT (₹)</span>
                </div>

                {generatedBill.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-start">
                    <span className="w-8 font-bold">{item.quantity}×</span>
                    <span className="flex-1 font-bold truncate pr-1">{item.dish_name_snapshot}</span>
                    <span className="w-16 text-right">₹{item.unit_price.toFixed(2)}</span>
                    <span className="w-16 text-right font-black">₹{item.subtotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {/* Financial Totals */}
              <div className="space-y-1 text-[11px] border-b border-dashed border-gray-400 pb-3">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₹{generatedBill.subtotal.toFixed(2)}</span>
                </div>
                {generatedBill.discount_amount > 0 && (
                  <div className="flex justify-between font-bold text-gray-700">
                    <span>Discount ({generatedBill.discount_reason || generatedBill.discount_type}):</span>
                    <span>-₹{generatedBill.discount_amount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Taxable Amount:</span>
                  <span>₹{generatedBill.taxable_amount.toFixed(2)}</span>
                </div>
                {generatedBill.tax_breakdown ? (
                  generatedBill.tax_breakdown.map((t: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-[10px] text-gray-600 pl-2">
                      <span>• {t.name} ({t.rate}%):</span>
                      <span>₹{t.amount.toFixed(2)}</span>
                    </div>
                  ))
                ) : (
                  <div className="flex justify-between text-[10px] text-gray-600">
                    <span>CGST (2.5%) + SGST (2.5%):</span>
                    <span>₹{generatedBill.tax_amount.toFixed(2)}</span>
                  </div>
                )}

                {generatedBill.service_charge_amount > 0 && (
                  <div className="flex justify-between text-[10px]">
                    <span>Service Charge ({generatedBill.service_charge_rate}%):</span>
                    <span>₹{generatedBill.service_charge_amount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-base font-black pt-2 border-t border-black">
                  <span>GRAND TOTAL (INR):</span>
                  <span>₹{generatedBill.grand_total.toFixed(2)}</span>
                </div>
              </div>

              {/* Thermal Barcode & Thank You */}
              <div className="text-center space-y-2 pt-1">
                <p className="text-[10px] font-bold uppercase tracking-wider bg-black text-white py-1 rounded">
                  Status: {generatedBill.status}
                </p>
                <div className="font-mono text-[9px] tracking-widest text-gray-500 font-bold">
                  ||||||||||||||||||||||||||||||||||||||
                  <br />
                  *{generatedBill.bill_number}*
                </div>
                <p className="text-[9px] font-bold text-gray-600 uppercase">
                  Thank you for dining with us! Please visit again.
                </p>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="flex-1 py-2 bg-black text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1"
                >
                  <Printer size={14} /> Print POS Slip
                </button>
              </div>
            </div>
          ) : paymentSuccessData ? (
            /* Successful Payment Confirmation Screen */
            <div className="bg-gradient-to-br from-emerald-950/40 via-black to-emerald-950/30 border border-emerald-500/40 rounded-3xl p-6 text-center space-y-4 shadow-2xl animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 size={36} className="animate-bounce" />
              </div>

              <div>
                <span className="text-[10px] bg-emerald-500 text-black font-black px-3 py-1 rounded-full uppercase tracking-wider">
                  Payment Successful & Settled
                </span>
                <h3 className="text-2xl font-black text-white mt-2">
                  ₹{paymentSuccessData.payment?.amount?.toFixed(2) || generatedBill?.grand_total.toFixed(2)} Paid (INR)
                </h3>
                <p className="text-xs text-gray-300 mt-1">
                  Method: <span className="font-bold text-emerald-400">{paymentSuccessData.payment?.payment_method}</span> • Ref: <code className="font-mono text-gray-400">{paymentSuccessData.payment?.payment_reference}</code>
                </p>
              </div>

              {paymentSuccessData.cash_details?.change_given > 0 && (
                <div className="bg-black/60 border border-gray-800 rounded-2xl p-3 max-w-xs mx-auto">
                  <p className="text-[10px] text-gray-400 uppercase font-bold">Cash Received: ₹{paymentSuccessData.cash_details.cash_received}</p>
                  <p className="text-lg font-black text-amber-400 mt-0.5">Return Change: ₹{paymentSuccessData.cash_details.change_given}</p>
                </div>
              )}

              <div className="bg-black/40 border border-gray-800 rounded-2xl p-3 text-xs text-gray-400 leading-relaxed max-w-sm mx-auto">
                ✅ Bill <span className="font-bold text-white">{generatedBill?.bill_number}</span> status updated to <span className="font-bold text-emerald-400">PAID</span>.
                <br />
                🧼 Table <span className="font-bold text-orange-400">{table.table_number}</span> status updated to <span className="font-bold text-yellow-400">Cleaning Required</span>.
              </div>

              <div className="pt-2 flex justify-center gap-3 flex-wrap">
                <button
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="py-2.5 px-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-lg"
                >
                  {downloadingPdf ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  <span>Download Official PDF Bill</span>
                </button>
                <button
                  onClick={() => setShowPosSlip(true)}
                  className="py-2.5 px-4 bg-gray-800 hover:bg-gray-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5"
                >
                  <Eye size={16} /> View Thermal POS Slip
                </button>
                <button
                  onClick={() => {
                    onSuccess();
                    onClose();
                  }}
                  className="py-2.5 px-6 bg-emerald-500 hover:bg-emerald-600 text-black font-black text-xs rounded-xl shadow-lg"
                >
                  Done
                </button>
              </div>
            </div>
          ) : loadingPreview ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <Loader2 size={32} className="animate-spin text-orange-500" />
              <p className="text-xs font-bold text-gray-400">Loading Order Items & Calculating Bill...</p>
            </div>
          ) : preview ? (
            <>
              {/* Itemized Snapshot Table */}
              <div className="bg-black/60 border border-gray-800/80 rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase text-gray-400 tracking-wider flex items-center justify-between">
                  <span>Itemized Order Snapshots (INR)</span>
                  <span className="text-[10px] text-orange-400 font-bold">{preview.items.length} Items</span>
                </h4>

                <div className="space-y-2 max-h-40 overflow-y-auto no-scrollbar pr-1">
                  {preview.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs py-1.5 border-b border-gray-800/40 last:border-0">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-gray-900 text-gray-400 text-[10px] font-bold flex items-center justify-center">
                          {item.quantity}×
                        </span>
                        <span className="font-bold text-gray-200">{item.dish_name_snapshot}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-white">₹{item.subtotal.toFixed(2)}</span>
                        <p className="text-[9px] text-gray-500">₹{item.unit_price.toFixed(2)} each</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Calculations Summary Box */}
              <div className="bg-gradient-to-br from-gray-900 via-black to-gray-900 border border-orange-500/30 rounded-2xl p-4 space-y-2 shadow-xl">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Items Subtotal:</span>
                  <span className="font-bold text-gray-200">₹{preview.subtotal.toFixed(2)}</span>
                </div>

                {preview.discount_amount > 0 && (
                  <div className="flex justify-between text-xs text-emerald-400 font-bold">
                    <span>Discount ({preview.discount_reason || preview.discount_type}):</span>
                    <span>-₹{preview.discount_amount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Taxable Amount:</span>
                  <span className="font-bold text-gray-200">₹{preview.taxable_amount.toFixed(2)}</span>
                </div>

                {/* Tax Breakdown */}
                {preview.tax_breakdown.map((t, idx) => (
                  <div key={idx} className="flex justify-between text-[11px] text-amber-400/90 pl-3">
                    <span>• {t.name} ({t.rate}%):</span>
                    <span className="font-bold">₹{t.amount.toFixed(2)}</span>
                  </div>
                ))}

                {preview.service_charge_amount > 0 && (
                  <div className="flex justify-between text-xs text-purple-300">
                    <span>Service Charge ({preview.service_charge_rate}%):</span>
                    <span className="font-bold">₹{preview.service_charge_amount.toFixed(2)}</span>
                  </div>
                )}

                {preview.rounding_amount !== 0 && (
                  <div className="flex justify-between text-[11px] text-gray-500">
                    <span>Rounding Adjustment:</span>
                    <span>{preview.rounding_amount > 0 ? `+₹${preview.rounding_amount.toFixed(2)}` : `-₹${Math.abs(preview.rounding_amount).toFixed(2)}`}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-gray-800 flex justify-between items-baseline">
                  <span className="text-sm font-black text-white">Final Bill Amount (INR):</span>
                  <span className="text-2xl font-black text-orange-400">₹{preview.grand_total.toFixed(2)}</span>
                </div>
              </div>

              {/* PAYMENT METHOD COLLECTION MODE */}
              {generatedBill && (
                <div className="bg-gray-900/80 border border-orange-500/40 rounded-3xl p-5 space-y-4 shadow-2xl animate-fade-in">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase text-amber-400 tracking-wider flex items-center gap-1.5">
                      <CreditCard size={14} /> Collect & Settle Payment
                    </h4>
                    <span className="text-[10px] bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2.5 py-0.5 rounded-full font-bold">
                      Bill {generatedBill.bill_number}
                    </span>
                  </div>

                  {/* Payment Method Tabs */}
                  <div className="grid grid-cols-3 gap-2 p-1 bg-black/60 border border-gray-800 rounded-2xl">
                    <button
                      type="button"
                      onClick={() => setActivePaymentTab("UPI")}
                      className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                        activePaymentTab === "UPI"
                          ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <QrCode size={14} /> UPI QR
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePaymentTab("CASH")}
                      className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                        activePaymentTab === "CASH"
                          ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <Banknote size={14} /> Cash
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePaymentTab("CARD")}
                      className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                        activePaymentTab === "CARD"
                          ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <CreditCard size={14} /> Card POS
                    </button>
                  </div>

                  {/* Tab 1: UPI QR View */}
                  {activePaymentTab === "UPI" && (
                    <div className="bg-black/60 border border-gray-800 rounded-2xl p-4 flex flex-col items-center justify-center text-center space-y-3">
                      {upiQrPayload ? (
                        <>
                          <div className="bg-white p-3 rounded-2xl shadow-inner border border-gray-200">
                            <QRCodeSVG value={upiQrPayload} size={150} level="H" includeMargin={true} fgColor="#0a0a0a" />
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-white">Scan with GPay, PhonePe, Paytm or BHIM</p>
                            <p className="text-[10px] text-gray-400 font-mono mt-0.5">Amount: ₹{generatedBill.grand_total.toFixed(2)}</p>
                          </div>
                        </>
                      ) : (
                        <p className="text-xs text-gray-400">Generating UPI QR payload...</p>
                      )}

                      <button
                        type="button"
                        onClick={handleVerifyPayment}
                        disabled={processingPayment}
                        className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-black font-black text-xs rounded-xl shadow-lg flex items-center justify-center gap-1.5 transition-transform active:scale-95"
                      >
                        {processingPayment ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                        <span>Verify & Confirm UPI Payment</span>
                      </button>
                    </div>
                  )}

                  {/* Tab 2: Cash View */}
                  {activePaymentTab === "CASH" && (
                    <div className="bg-black/60 border border-gray-800 rounded-2xl p-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 uppercase">Cash Received (₹)</label>
                          <input
                            type="number"
                            value={cashReceived}
                            onChange={(e) => setCashReceived(e.target.value === "" ? "" : parseFloat(e.target.value))}
                            placeholder={`e.g. ${generatedBill.grand_total}`}
                            className="w-full bg-black border border-gray-800 rounded-xl py-2 px-3 text-sm font-black text-white outline-none focus:border-orange-500 mt-1"
                          />
                        </div>
                        <div className="bg-gray-900 border border-gray-800 p-2.5 rounded-xl text-right flex flex-col justify-between">
                          <span className="text-[10px] font-bold text-gray-400 uppercase">Return Change</span>
                          <span className={`text-lg font-black ${changeGiven >= 0 ? "text-amber-400" : "text-red-400"}`}>
                            ₹{changeGiven.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleSettleCashPayment}
                        disabled={processingPayment}
                        className="w-full py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-40 text-white font-black text-xs rounded-xl shadow-lg flex items-center justify-center gap-1.5 transition-transform active:scale-95"
                      >
                        {processingPayment ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                        <span>Confirm Cash Settlement (₹{generatedBill.grand_total.toFixed(2)})</span>
                      </button>
                    </div>
                  )}

                  {/* Tab 3: Card POS View */}
                  {activePaymentTab === "CARD" && (
                    <div className="bg-black/60 border border-gray-800 rounded-2xl p-4 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center justify-center mx-auto">
                        <CreditCard size={24} />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-white">POS Card Reader Terminal</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">Swipe, Dip or Tap Card on terminal for ₹{generatedBill.grand_total.toFixed(2)}</p>
                      </div>

                      <button
                        type="button"
                        onClick={handleVerifyPayment}
                        disabled={processingPayment}
                        className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-black font-black text-xs rounded-xl shadow-lg flex items-center justify-center gap-1.5 transition-transform active:scale-95"
                      >
                        {processingPayment ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                        <span>Confirm Terminal Card Payment</span>
                      </button>
                    </div>
                  )}

                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center space-y-2">
              <Utensils size={36} className="text-gray-600 mx-auto" />
              <p className="text-xs font-bold text-gray-400">No active orders available for billing.</p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-gray-950 border-t border-gray-800 flex items-center justify-between shrink-0 gap-3">
          <div className="flex items-center gap-2">
            {generatedBill && (
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="py-2.5 px-4 bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md transition-colors"
              >
                {downloadingPdf ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                <span>Download Official PDF Bill</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrintReceipt}
              disabled={!preview}
              className="py-2.5 px-5 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-gray-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Printer size={16} /> Print Receipt
            </button>
          </div>

          {!generatedBill && (
            <button
              type="button"
              onClick={() => handleGenerateBill(false)}
              disabled={!preview || generatingBill}
              className="py-2.5 px-6 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-40 text-white rounded-xl text-xs font-black shadow-lg shadow-orange-500/20 flex items-center gap-2 transition-transform active:scale-95"
            >
              {generatingBill ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
              <span>Generate Bill</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
