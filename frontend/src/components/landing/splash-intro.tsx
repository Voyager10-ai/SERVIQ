"use client";

import { useState, useEffect } from "react";

export function SplashIntro({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<"logo" | "expand" | "done">("logo");

  useEffect(() => {
    // Phase 1: Show logo for 1.2s
    const t1 = setTimeout(() => setPhase("expand"), 1200);
    // Phase 2: Expand animation for 0.6s then reveal content
    const t2 = setTimeout(() => setPhase("done"), 1800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (phase === "done") {
    return <>{children}</>;
  }

  return (
    <>
      {/* Splash Overlay */}
      <div
        className={`fixed inset-0 z-[9999] bg-gray-950 flex items-center justify-center transition-all duration-500 ${
          phase === "expand" ? "opacity-0 scale-110" : "opacity-100 scale-100"
        }`}
      >
        {/* Background ambient glow */}
        <div className="absolute w-[400px] h-[400px] bg-orange-500/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute w-[300px] h-[300px] bg-[#2ec4b6]/10 rounded-full blur-[100px] translate-x-20 -translate-y-10 pointer-events-none" />

        {/* Logo Animation */}
        <div className={`flex flex-col items-center gap-4 transition-all duration-700 ${
          phase === "logo" ? "scale-100 opacity-100" : "scale-150 opacity-0"
        }`}>
          {/* The "S" Logo */}
          <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-orange-500/30 animate-pulse">
            <span className="text-white font-black text-4xl">S</span>
          </div>

          {/* Brand Name */}
          <div className="flex items-center gap-1">
            <span className="text-3xl font-extrabold text-white tracking-tight">
              Serv<span className="text-orange-500">IQ</span>
            </span>
          </div>

          {/* Tagline with typing effect */}
          <p className="text-gray-500 text-sm font-medium tracking-widest uppercase animate-pulse">
            AI-Powered Restaurant Platform
          </p>

          {/* Loading bar */}
          <div className="w-32 h-1 bg-gray-800 rounded-full overflow-hidden mt-4">
            <div className="h-full bg-gradient-to-r from-orange-500 to-[#2ec4b6] rounded-full animate-loading-bar" />
          </div>
        </div>
      </div>

      {/* Pre-render children hidden behind splash */}
      <div className="opacity-0">{children}</div>
    </>
  );
}
