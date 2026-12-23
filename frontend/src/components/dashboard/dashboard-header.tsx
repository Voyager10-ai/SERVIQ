"use client";

import { useAuth } from "@/hooks/use-auth";
import { Search } from "lucide-react";
import { BurgerToggle } from "@/components/ui/burger-toggle";
import { NotificationCenter } from "@/components/layout/notification-center";

export function DashboardHeader() {
  const { user } = useAuth();
  const userName = user?.full_name || "Dine Manager";

  return (
    <header className="h-14 flex items-center justify-between px-1 animate-slide-down">
      {/* Search Bar - Soft Light Pill Input */}
      <div className="flex items-center bg-gray-100/80 border border-gray-200/80 h-11 px-4 rounded-full w-full max-w-sm shadow-sm group focus-within:ring-2 focus-within:ring-orange-500/30 transition-all">
        <Search size={18} className="text-gray-400 group-focus-within:text-orange-500 transition-colors" />
        <input 
          type="text" 
          placeholder="Search..." 
          className="bg-transparent border-none outline-none text-gray-800 px-3 w-full placeholder:text-gray-400 text-sm font-medium"
        />
      </div>

      <div className="flex items-center gap-3">
        {/* Burger Theme Toggle in Top Right Corner */}
        <BurgerToggle />

        {/* Real-Time Notification Center */}
        <NotificationCenter />

        {/* User Pill Badge matching reference screenshot ("FUAD ABRAR" badge) */}
        <div className="h-10 bg-[#fcd34d] border border-amber-300 rounded-full flex items-center gap-2.5 px-3 shadow-md cursor-pointer hover:scale-105 transition-all">
          <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center font-bold text-xs">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="pr-1 leading-tight">
            <span className="text-[9px] text-gray-700 block font-semibold uppercase tracking-wider">welcome back</span>
            <span className="text-xs font-black text-black uppercase tracking-tight">{userName.toUpperCase()}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
