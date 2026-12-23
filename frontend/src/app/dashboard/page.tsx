"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  UtensilsCrossed,
  LayoutGrid,
  QrCode,
  ClipboardList,
  ChefHat,
  Package,
  BarChart3,
  Loader2,
  TrendingUp,
  Clock,
  CheckCircle2,
  Calendar,
  CreditCard,
  DollarSign,
  Receipt,
  Sun,
  Droplets,
  Wind
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/context/theme-context";
import api from "@/lib/api";
import type { Restaurant, Table } from "@/types";
import { TableBillingModal } from "@/components/table/table-billing-modal";
import StrokeText from "@/components/ui/StrokeText";

export default function DashboardPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const router = useRouter();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(true);
  const [isBillingModalOpen, setIsBillingModalOpen] = useState(false);
  const [billingTable, setBillingTable] = useState<Table | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!isLoading && user && !user.has_onboarded) {
      router.push("/onboarding");
      return;
    }
  }, [isLoading, isAuthenticated, user, router]);

  useEffect(() => {
    if (isAuthenticated) {
      api
        .get<Restaurant>("/restaurant/me")
        .then(({ data }) => setRestaurant(data))
        .catch(() => {})
        .finally(() => setLoadingRestaurant(false));
    } else if (!isLoading) {
      setLoadingRestaurant(false);
    }
  }, [isAuthenticated, isLoading, user]);

  const handleOpenBilling = async () => {
    try {
      const res = await api.get<Table[]>("/tables");
      const occupiedTable = res.data.find((t) => t.status === "Occupied") || res.data[0];
      setBillingTable(occupiedTable || null);
      setIsBillingModalOpen(true);
    } catch (e) {
      console.error("Failed to load table for billing", e);
    }
  };

  if (isLoading || !isAuthenticated || loadingRestaurant) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div className="space-y-5 pt-1">
      {/* Greeting Header */}
      <div className="mb-2 space-y-1">
        <StrokeText
          text="GREETINGS SERVIQ DEMO RESTRO"
          strokeColor="#A78BFA"
          fillColor="#F8FAFC"
          strokeWidth={1.4}
          drawDuration={1.6}
          fillDelay={0.2}
          stagger={0.05}
          ease="power2.out"
          trigger="mount"
          fillMode="wipe"
          fontSize={48}
          fontWeight={800}
          letterSpacing={-2}
        />
        <p className={`text-sm font-bold text-center ${isDark ? "text-gray-400" : "text-gray-700"}`}>
          Here&apos;s today&apos;s real-time operational overview for {restaurant?.restaurant_name || "ServIQ Demo Restro"}.
        </p>
      </div>

      {/* TOP ROW: 3 Stat Bento Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        
        {/* Card 1: Total Orders Today */}
        <div className={`rounded-[2rem] p-6 shadow-md relative overflow-hidden flex items-center justify-between group hover:scale-[1.02] transition-all duration-300 ${
          isDark ? "bg-[#141414] border border-gray-800 text-white" : "bg-[#e9d5ff]"
        }`}>
          <div>
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-4 ${
              isDark ? "bg-[#2ec4b6]/10 text-[#2ec4b6]" : "bg-purple-900/10 text-purple-950"
            }`}>
              <ClipboardList size={14} /> Total Orders Today
            </div>
            <h2 className={`text-5xl font-black tracking-tight mb-2 ${isDark ? "text-white" : "text-[#3b0764]"}`}>200</h2>
            <div className={`inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full ${
              isDark ? "bg-[#2ec4b6]/20 text-[#2ec4b6]" : "bg-white/60 text-purple-900"
            }`}>
              <TrendingUp size={12} className="mr-1" /> 10% vs last week
            </div>
          </div>
          <div className="w-24 h-24 bg-black/20 rounded-full flex items-center justify-center text-5xl shadow-inner shrink-0 group-hover:scale-110 group-hover:ring-4 group-hover:ring-[#2ec4b6]/40 group-hover:bg-black/40 group-hover:shadow-[0_0_25px_rgba(46,196,182,0.4)] transition-all duration-300 cursor-pointer">
            <span className="inline-block group-hover:animate-emoji-slide transition-transform">🍽️</span>
          </div>
        </div>

        {/* Card 2: Total Revenue Today */}
        <div className={`rounded-[2rem] p-6 shadow-md relative overflow-hidden flex items-center justify-between group hover:scale-[1.02] transition-all duration-300 ${
          isDark ? "bg-[#141414] border border-gray-800 text-white" : "bg-[#fdba74]"
        }`}>
          <div>
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-4 ${
              isDark ? "bg-orange-500/10 text-orange-400" : "bg-orange-950/10 text-orange-950"
            }`}>
              <DollarSign size={14} /> Total Revenue Today
            </div>
            <h2 className={`text-5xl font-black tracking-tight mb-2 ${isDark ? "text-white" : "text-[#431407]"}`}>₹44,800</h2>
            <div className={`inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full ${
              isDark ? "bg-orange-500/20 text-orange-400" : "bg-white/60 text-orange-950"
            }`}>
              <TrendingUp size={12} className="mr-1" /> 10% vs last week
            </div>
          </div>
          <div className="w-24 h-24 bg-black/20 rounded-full flex items-center justify-center text-5xl shadow-inner shrink-0 group-hover:scale-110 group-hover:ring-4 group-hover:ring-orange-500/40 group-hover:bg-black/40 group-hover:shadow-[0_0_25px_rgba(249,115,22,0.4)] transition-all duration-300 cursor-pointer">
            <span className="inline-block group-hover:animate-emoji-slide transition-transform">🍔</span>
          </div>
        </div>

        {/* Card 3: Active Tables Today */}
        <div className={`rounded-[2rem] p-6 shadow-md relative overflow-hidden flex items-center justify-between group hover:scale-[1.02] transition-all duration-300 ${
          isDark ? "bg-[#141414] border border-gray-800 text-white" : "bg-[#fbcfe8]"
        }`}>
          <div>
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-4 ${
              isDark ? "bg-pink-500/10 text-pink-400" : "bg-pink-950/10 text-pink-950"
            }`}>
              <LayoutGrid size={14} /> Active Tables Today
            </div>
            <h2 className={`text-5xl font-black tracking-tight mb-2 ${isDark ? "text-white" : "text-[#500724]"}`}>25</h2>
            <div className={`inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full ${
              isDark ? "bg-pink-500/20 text-pink-400" : "bg-white/60 text-pink-950"
            }`}>
              <TrendingUp size={12} className="mr-1" /> 10% vs last month
            </div>
          </div>
          <div className="w-24 h-24 bg-black/20 rounded-full flex items-center justify-center text-5xl shadow-inner shrink-0 group-hover:scale-110 group-hover:ring-4 group-hover:ring-pink-500/40 group-hover:bg-black/40 group-hover:shadow-[0_0_25px_rgba(236,72,153,0.4)] transition-all duration-300 cursor-pointer">
            <span className="inline-block group-hover:animate-emoji-slide transition-transform">🍷</span>
          </div>
        </div>

      </div>

      {/* MIDDLE ROW: 3 Bento Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        
        {/* Widget 1: Live Orders */}
        <div className={`rounded-[2rem] p-6 shadow-md ${
          isDark ? "bg-[#141414] border border-gray-800 text-white" : "bg-[#fef3c7]"
        }`}>
          <h3 className={`text-xl font-black mb-4 ${isDark ? "text-white" : "text-[#78350f]"}`}>Live Orders</h3>
          <div className="space-y-3">
            {[
              { name: "Table 01 - Bella", time: "Today 10:30 AM", type: "Checkup", badgeBg: isDark ? "bg-[#2ec4b6] text-black font-bold" : "bg-black text-white" },
              { name: "Table 02 - Rocky", time: "Today 10:25 AM", type: "Dine-In", badgeBg: "bg-[#f97316] text-white font-bold" },
              { name: "Table 03 - Charlie", time: "Today 10:15 AM", type: "Takeaway", badgeBg: "bg-amber-600 text-white font-bold" },
              { name: "Table 04 - Maggy", time: "Today 09:50 AM", type: "QR Order", badgeBg: "bg-amber-600 text-white font-bold" },
            ].map((order, i) => (
              <div key={i} className={`rounded-2xl p-3 flex items-center justify-between shadow-sm ${
                isDark ? "bg-black/60 border border-gray-800" : "bg-white/80"
              }`}>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-amber-200 flex items-center justify-center text-base font-bold text-black">
                    🍕
                  </div>
                  <div>
                    <p className={`text-xs font-bold ${isDark ? "text-white" : "text-gray-900"}`}>{order.name}</p>
                    <p className={`text-[10px] ${isDark ? "text-gray-400" : "text-gray-500"}`}>{order.time}</p>
                  </div>
                </div>
                <span className={`text-[10px] px-3 py-1 rounded-full ${order.badgeBg}`}>
                  {order.type}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Widget 2: Tables Data Summary */}
        <div className={`rounded-[2rem] p-6 shadow-md flex flex-col justify-between ${
          isDark ? "bg-[#141414] border border-gray-800 text-white" : "bg-[#dcfce7]"
        }`}>
          <div>
            <h3 className={`text-xl font-black mb-4 ${isDark ? "text-white" : "text-[#14532d]"}`}>Tables Data Summary</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={`border-b pb-2 ${isDark ? "text-[#2ec4b6] border-gray-800" : "text-[#166534] border-green-300/60"}`}>
                    <th className="pb-2 font-bold">Name</th>
                    <th className="pb-2 font-bold">Table ID</th>
                    <th className="pb-2 font-bold">Status</th>
                    <th className="pb-2 font-bold">Billing</th>
                  </tr>
                </thead>
                <tbody className={`divide-y font-medium ${isDark ? "divide-gray-800 text-gray-300" : "divide-green-200/50 text-gray-800"}`}>
                  {[
                    { name: "Table T1 (4 Pax)", id: "T1", status: "Available", time: "Ready" },
                    { name: "Table T2 (2 Pax)", id: "T2", status: "Occupied", time: "Pending Bill" },
                    { name: "Table T3 (6 Pax)", id: "T3", status: "Available", time: "Ready" },
                    { name: "Table T4 (4 Pax)", id: "T4", status: "Cleaning", time: "Preparing" },
                  ].map((row, i) => (
                    <tr key={i} className="hover:bg-white/5 transition-colors">
                      <td className={`py-2.5 font-bold ${isDark ? "text-white" : "text-gray-900"}`}>{row.name}</td>
                      <td className="py-2.5 opacity-70">{row.id}</td>
                      <td className="py-2.5">
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                          row.status === "Occupied"
                            ? "bg-red-500/20 text-red-400 border border-red-500/30"
                            : isDark ? "bg-[#2ec4b6]/20 text-[#2ec4b6]" : "bg-green-700 text-white"
                        }`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="py-2.5 opacity-70 font-bold">{row.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Widget 3: Dining Schedule */}
        <div className={`rounded-[2rem] p-6 shadow-md border flex flex-col justify-between ${
          isDark ? "bg-[#141414] border-gray-800 text-white" : "bg-white border-gray-100"
        }`}>
          <div>
            <h3 className="text-xl font-black mb-4">Dining Schedule</h3>
            <div className={`space-y-4 relative border-l-2 pl-4 ml-2 ${isDark ? "border-gray-800" : "border-purple-200"}`}>
              {[
                { time: "12:30 PM - 01:30 PM", name: "Table T1 (Ground Floor)", desc: "Reserved for 4 Guests" },
                { time: "02:00 PM - 03:00 PM", name: "Table T3 (Terrace Deck)", desc: "Corporate Lunch Reservation" },
                { time: "08:00 PM - 09:30 PM", name: "Table T2 (Private Booth)", desc: "Chef Tasting Menu" },
              ].map((item, i) => (
                <div key={i} className="relative">
                  <div className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full border-2 ${
                    isDark ? "bg-[#2ec4b6] border-black" : "bg-purple-600 border-white"
                  }`} />
                  <p className={`text-[10px] font-bold uppercase ${isDark ? "text-[#2ec4b6]" : "text-purple-600"}`}>{item.time}</p>
                  <p className="text-xs font-extrabold mt-0.5">{item.name}</p>
                  <p className={`text-[11px] mt-0.5 ${isDark ? "text-gray-400" : "text-gray-500"}`}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* BOTTOM ROW: 3 Bento Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 pb-6">
        
        {/* Bottom 1: Sales Breakdown */}
        <div className={`rounded-[2rem] p-6 shadow-md flex items-center justify-between ${
          isDark ? "bg-[#141414] border border-gray-800 text-white" : "bg-[#fefce8]"
        }`}>
          <div>
            <h3 className={`text-xl font-black mb-1 ${isDark ? "text-white" : "text-[#713f12]"}`}>Sales Breakdown</h3>
            <p className={`text-xs font-medium mb-4 ${isDark ? "text-gray-400" : "text-amber-700"}`}>Menu item popularity this month.</p>
            <div className="space-y-1 text-xs font-bold">
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-[#2ec4b6]" /> Mains 41%</div>
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-orange-500" /> Drinks 32%</div>
              <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-pink-500" /> Desserts 27%</div>
            </div>
          </div>

          {/* Donut Chart Graphic */}
          <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="38" stroke={isDark ? "#1f2937" : "#fef08a"} strokeWidth="12" fill="none" />
              <circle cx="50" cy="50" r="38" stroke="#2ec4b6" strokeWidth="12" fill="none" strokeDasharray="238" strokeDashoffset="97" strokeLinecap="round" />
              <circle cx="50" cy="50" r="38" stroke="#f97316" strokeWidth="12" fill="none" strokeDasharray="238" strokeDashoffset="160" strokeLinecap="round" />
            </svg>
            <span className="absolute text-xl">🍕</span>
          </div>
        </div>

        {/* Bottom 2: Monthly Revenue Matrix */}
        <div className={`rounded-[2rem] p-6 shadow-md flex flex-col justify-between ${
          isDark ? "bg-[#141414] border border-gray-800 text-white" : "bg-[#f3e8ff]"
        }`}>
          <h3 className={`text-xl font-black mb-4 ${isDark ? "text-white" : "text-[#4c1d95]"}`}>Monthly Revenue</h3>
          <div className="grid grid-cols-12 gap-1.5 items-center my-auto">
            {Array.from({ length: 36 }).map((_, i) => (
              <div 
                key={i} 
                className={`h-4 rounded-full transition-transform hover:scale-125 ${
                  i % 3 === 0 
                    ? isDark ? "bg-[#2ec4b6]" : "bg-purple-900" 
                    : i % 2 === 0 
                    ? isDark ? "bg-gray-700" : "bg-purple-400" 
                    : isDark ? "bg-gray-900" : "bg-purple-200"
                }`} 
              />
            ))}
          </div>
          <div className={`flex justify-between text-[10px] font-bold mt-2 ${isDark ? "text-gray-400" : "text-purple-900"}`}>
            <span>₹40,000</span>
            <span>₹25,000</span>
            <span>₹10,000</span>
            <span>₹0</span>
          </div>
        </div>

        {/* Bottom 3: Live Weather, Date & Time Mix Widget */}
        <div className={`rounded-[2rem] p-6 shadow-md flex flex-col justify-between border ${
          isDark ? "bg-[#141414] border-gray-800 text-white" : "bg-[#eff6ff] border-blue-100"
        }`}>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-xs font-extrabold flex items-center gap-1.5 ${isDark ? "text-amber-400" : "text-blue-900"}`}>
                <Sun size={16} className="text-amber-400 animate-spin-slow" /> Weather & Time Mix
              </span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full font-extrabold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                Live Sync
              </span>
            </div>
            <h4 className="text-2xl font-black tracking-tight text-white flex items-baseline gap-2">
              <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              <span className="text-xs font-bold text-gray-400">
                {new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </h4>
          </div>

          {/* Weather Details Grid */}
          <div className={`my-3 p-3 rounded-2xl border flex items-center justify-between ${
            isDark ? "bg-black/60 border-gray-800" : "bg-white border-blue-100"
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-black shadow-md font-bold">
                ⛅
              </div>
              <div>
                <p className="text-lg font-black text-white leading-none">28°C</p>
                <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Partly Cloudy • Mumbai</p>
              </div>
            </div>

            <div className="text-right space-y-0.5 text-[10px] text-gray-400 font-medium">
              <p className="flex items-center justify-end gap-1"><Droplets size={10} className="text-blue-400" /> 65% Humidity</p>
              <p className="flex items-center justify-end gap-1"><Wind size={10} className="text-emerald-400" /> 12 km/h Wind</p>
            </div>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/30 p-2.5 rounded-xl text-[11px] text-amber-200 font-semibold flex items-center gap-2">
            <span className="text-base">💡</span>
            <span>Warm evening forecast — Outdoor seating & cold beverage demand expected to surge by 25%.</span>
          </div>
        </div>

      </div>

      <TableBillingModal
        isOpen={isBillingModalOpen}
        onClose={() => setIsBillingModalOpen(false)}
        table={billingTable}
        onSuccess={() => {}}
      />
    </div>
  );
}
