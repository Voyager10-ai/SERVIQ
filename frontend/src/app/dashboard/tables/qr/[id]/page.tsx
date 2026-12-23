"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Printer, Download, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { Table, Restaurant } from "@/types";
import { QRCodeSVG } from "qrcode.react";

export default function QRPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  
  const [table, setTable] = useState<Table | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tableRes, restRes] = await Promise.all([
          api.get<Table>(`/tables/${id}`),
          api.get<Restaurant>("/restaurant/me"),
        ]);
        setTable(tableRes.data);
        setRestaurant(restRes.data);
      } catch (error) {
        console.error("Failed to load table", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPNG = async () => {
    try {
      const res = await api.get(`/tables/${id}/download/png`);
      const link = document.createElement("a");
      link.href = res.data.image;
      link.download = `table-${table?.table_number}-qr.png`;
      link.click();
    } catch (err) {
      console.error("Failed to download PNG", err);
      alert("Failed to download PNG. Please try again.");
    }
  };

  if (loading || !table || !restaurant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <Loader2 size={32} className="animate-spin text-orange-500" />
      </div>
    );
  }

  // The URL encoded in the QR code (dynamic origin for local/prod)
  const appOrigin = typeof window !== "undefined" ? window.location.origin : "https://serviq.app";
  const qrUrl = `${appOrigin}/menu/${table.qr_token}`;
  const menuPath = `/menu/${table.qr_token}`;

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Top action bar - Hidden during print */}
      <div className="print:hidden p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900 sticky top-0 z-10">
        <button 
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm font-bold"
        >
          <ArrowLeft size={20} /> Back to Layout
        </button>
        <div className="flex items-center gap-3">
          <a
            href={menuPath}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-lg text-sm font-bold shadow-md transition-transform hover:scale-105"
          >
            📱 Open Live QR Menu (New Tab)
          </a>
          <button 
            onClick={handleDownloadPNG}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <Download size={16} /> PNG
          </button>
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <Printer size={16} /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* Main content - Centered for view, fills page for print */}
      <div className="flex-1 flex items-center justify-center p-8 print:p-0 print:block">
        
        {/* Printable Card Area */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-[400px] w-full text-center print:shadow-none print:max-w-none print:h-screen print:flex print:flex-col print:items-center print:justify-center">
          
          <div className="mb-8">
            <h1 className="text-3xl font-black text-gray-900 tracking-tight uppercase">
              {restaurant.restaurant_name}
            </h1>
            <p className="text-gray-500 font-medium mt-1 uppercase tracking-widest text-sm">
              Scan to view menu
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl inline-block shadow-sm border border-gray-100 mb-8">
            <QRCodeSVG 
              value={qrUrl} 
              size={240}
              level="H"
              includeMargin={true}
              fgColor="#111827"
              className="w-full max-w-[240px] h-auto"
            />
          </div>

          <div>
            <p className="text-gray-400 uppercase tracking-widest text-xs font-bold mb-1">
              Table
            </p>
            <h2 className="text-5xl font-black text-orange-500">
              {table.table_number}
            </h2>
          </div>
          
          <div className="mt-12 text-[10px] text-gray-400 font-medium">
            Powered by ServIQ
          </div>
        </div>

      </div>

      {/* Print Specific CSS to hide everything except the card */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body { background: white; }
          .print\\:hidden { display: none !important; }
          @page { size: portrait; margin: 0; }
        }
      `}} />
    </div>
  );
}
