"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  UtensilsCrossed,
  LayoutGrid,
  QrCode,
  ClipboardList,
  ChefHat,
  Package,
  BarChart3,
  Bot,
  Settings,
  LogOut,
  User as UserIcon,
  ShieldCheck
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard", soon: false },
  { icon: ShieldCheck, label: "Manager Control", href: "/dashboard/manager", soon: false },
  { icon: UtensilsCrossed, label: "My Menu", href: "/dashboard/menu", soon: false },
  { icon: LayoutGrid, label: "Tables Plan", href: "/dashboard/tables", soon: false },
  { icon: QrCode, label: "Digital Dining Hub", href: "/dashboard/qr", soon: false },
  { icon: ClipboardList, label: "Orders & Waiter", href: "/dashboard/orders", soon: false },
  { icon: ChefHat, label: "Kitchen KDS", href: "/kitchen/dashboard", soon: false, newTab: true },
  { icon: Package, label: "Inventory", href: "/dashboard/inventory", soon: true },
  { icon: BarChart3, label: "Analytics", href: "/dashboard/analytics", soon: true },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-[#250905] text-white rounded-[2rem] p-5 shadow-2xl justify-between shrink-0 animate-slide-right">
      {/* Brand Logo Header */}
      <div>
        <Link href="/dashboard" className="flex items-center gap-3 px-2 py-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20">
            <span className="text-white font-extrabold text-xl">S</span>
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-white">
            Serv<span className="text-orange-500">IQ</span>
          </span>
        </Link>

        {/* Navigation Items List */}
        <nav className="flex flex-col gap-1.5 overflow-y-auto max-h-[calc(100vh-16rem)] no-scrollbar">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const isMenu = item.href === "/dashboard/menu";
            
            return (
              <div key={item.label} className="flex flex-col gap-1">
                <Link
                  href={item.href}
                  target={item.newTab ? "_blank" : undefined}
                  rel={item.newTab ? "noopener noreferrer" : undefined}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    isActive
                      ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/30 font-bold scale-[1.02]"
                      : "text-gray-300 hover:text-white hover:bg-white/5"
                  } ${item.soon ? "opacity-60 cursor-not-allowed" : ""}`}
                >
                  <item.icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                  <span>{item.label}</span>
                  {item.soon && (
                    <span className="ml-auto text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-gray-400 font-normal">
                      Soon
                    </span>
                  )}
                </Link>

                {/* Menu Management Sub-items */}
                {isMenu && pathname.startsWith("/dashboard/menu") && (
                  <div className="ml-5 pl-3 border-l-2 border-orange-500/40 flex flex-col gap-1 my-1 animate-fade-in">
                    <Link
                      href="/dashboard/menu?tab=categories"
                      className="text-xs text-gray-300 hover:text-orange-400 py-1 px-2 rounded-md transition-colors flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-400"></span> Categories
                    </Link>
                    <Link
                      href="/dashboard/menu?tab=dishes"
                      className="text-xs text-gray-300 hover:text-orange-400 py-1 px-2 rounded-md transition-colors flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span> Dishes
                    </Link>
                    <Link
                      href="/dashboard/menu?tab=combos"
                      className="text-xs text-gray-300 hover:text-orange-400 py-1 px-2 rounded-md transition-colors flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-400"></span> Combos
                    </Link>
                    <Link
                      href="/dashboard/menu?tab=preview"
                      className="text-xs text-gray-300 hover:text-orange-400 py-1 px-2 rounded-md transition-colors flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Menu Preview
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

      </div>

      {/* Bottom Settings & User Profile */}
      <div className="border-t border-white/10 pt-4 flex flex-col gap-2">
        <button className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
          <Settings size={18} />
          <span>Settings</span>
        </button>

        <button 
          onClick={logout}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-300 hover:text-red-400 hover:bg-white/5 transition-colors"
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>

        {/* User Card */}
        <div className="mt-2 bg-white/5 rounded-xl p-3 flex items-center gap-3 border border-white/5">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center font-bold text-white shadow-md shrink-0">
            {user?.full_name ? user.full_name.charAt(0).toUpperCase() : <UserIcon size={18} />}
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-white truncate">{user?.full_name || "Manager"}</p>
            <p className="text-[10px] text-gray-400 truncate">{user?.email || "admin@serviq.com"}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
