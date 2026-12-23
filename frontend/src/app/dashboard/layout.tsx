"use client";

import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { useTheme } from "@/context/theme-context";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className={`min-h-screen p-3 sm:p-5 font-sans transition-colors duration-500 ${
      isDark ? "bg-black" : "bg-[#f7c873]"
    }`}>
      {/* Main Bento Surface */}
      <div className={`h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2.5rem)] rounded-[2.5rem] p-3 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 overflow-hidden shadow-2xl animate-bento-appear transition-colors duration-500 ${
        isDark ? "bg-[#090909] text-white border border-gray-800" : "bg-white text-gray-900"
      }`}>
        <DashboardSidebar />
        
        <div className="flex-1 flex flex-col gap-3 sm:gap-4 overflow-hidden">
          <DashboardHeader />
          
          <main className="flex-1 overflow-y-auto pb-2 no-scrollbar">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
