"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, Sparkles } from "lucide-react";
import { BurgerToggle } from "@/components/ui/burger-toggle";
import { useTheme } from "@/context/theme-context";

import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-xl border-b transition-colors duration-500 animate-slide-down ${
      isDark 
        ? "bg-gray-950/80 border-gray-800/80 text-white" 
        : "bg-white/80 border-amber-200/80 text-gray-900 shadow-sm"
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform">
              <span className="text-white font-bold text-base">S</span>
            </div>
            <span className={`text-xl font-bold tracking-tight ${isDark ? "text-white" : "text-gray-900"}`}>
              Serv<span className="text-orange-500">iq</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className={`text-sm font-medium transition-colors ${isDark ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-gray-900"}`}>
              Features
            </a>
            <a href="#how-it-works" className={`text-sm font-medium transition-colors ${isDark ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-gray-900"}`}>
              How It Works
            </a>
            <BurgerToggle />
            <Link
              href="/login"
              className={`text-sm transition-colors font-medium ${isDark ? "text-gray-300 hover:text-white" : "text-gray-700 hover:text-gray-900"}`}
            >
              Sign In
            </Link>
            <Link href="/register">
              <LiquidMetalButton label="Get Started Free" />
            </Link>
          </div>

          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`md:hidden p-2 ${isDark ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-gray-900"}`}
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {isOpen && (
          <div className={`md:hidden pb-4 space-y-3 border-t pt-3 ${isDark ? "border-gray-800" : "border-gray-100"}`}>
            <a href="#features" className="block text-sm py-2 font-medium">
              Features
            </a>
            <a href="#how-it-works" className="block text-sm py-2 font-medium">
              How It Works
            </a>
            <Link href="/login" className="block text-sm py-2 font-medium">
              Sign In
            </Link>
            <Link
              href="/register"
              className="block text-center px-5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-medium rounded-full shadow-lg"
            >
              Get Started Free
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
