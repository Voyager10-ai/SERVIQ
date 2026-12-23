"use client";

import { useTheme } from "@/context/theme-context";
import { Sun, Moon } from "lucide-react";

interface BurgerToggleProps {
  compact?: boolean;
}

export function BurgerToggle({ compact = true }: BurgerToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      type="button"
      title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
      aria-label="Toggle Theme"
      className={`relative rounded-full p-1 transition-all duration-500 shadow-md flex items-center border ${
        compact ? "w-20 h-10" : "w-28 h-12"
      } ${
        isDark
          ? "bg-gray-950 border-gray-800 shadow-[0_0_12px_rgba(46,196,182,0.3)]"
          : "bg-amber-100 border-amber-300 shadow-inner"
      }`}
    >
      {/* Background Track Icons */}
      <div className="absolute inset-0 px-2.5 flex items-center justify-between pointer-events-none text-xs">
        <Sun size={14} className={`transition-opacity ${isDark ? "opacity-40 text-amber-400" : "opacity-0"}`} />
        <Moon size={14} className={`transition-opacity ${!isDark ? "opacity-40 text-indigo-400" : "opacity-0"}`} />
      </div>

      {/* Sliding Burger Handle */}
      <div
        className={`bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg transform transition-all duration-500 ease-out z-10 ${
          compact ? "w-8 h-8 text-base" : "w-10 h-10 text-xl"
        } ${
          isDark
            ? "translate-x-0 rotate-0"
            : compact
            ? "translate-x-[40px] rotate-[360deg]"
            : "translate-x-[64px] rotate-[360deg]"
        }`}
      >
        <span className="filter drop-shadow-sm select-none">
          🍔
        </span>
      </div>
    </button>
  );
}
