"use client";

import { useState, useEffect, useRef } from "react";
import { Store, Utensils, LayoutGrid, ChefHat, Sparkles, TrendingUp, ArrowDown, ChevronRight, Check } from "lucide-react";

export function RestaurantScrollJourney() {
  const [activeStep, setActiveStep] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      
      // Calculate how far down the section we have scrolled (0 to 1)
      const totalScrollable = rect.height - windowHeight;
      if (totalScrollable <= 0) return;
      
      const currentScroll = Math.max(0, -rect.top);
      const progress = Math.min(1, currentScroll / totalScrollable);

      if (progress < 0.25) {
        setActiveStep(1);
      } else if (progress < 0.5) {
        setActiveStep(2);
      } else if (progress < 0.75) {
        setActiveStep(3);
      } else {
        setActiveStep(4);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div ref={containerRef} className="relative bg-gray-950 text-white min-h-[180vh]">
      {/* Sticky Viewport Stage */}
      <div className="sticky top-16 pt-8 pb-12 flex flex-col justify-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#2ec4b6]/10 text-[#2ec4b6] border border-[#2ec4b6]/20 rounded-full text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles size={14} /> Dynamic Scroll Journey
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-2">
            Watch ServIQ Power Your Restaurant
          </h2>
          <p className="text-gray-400 text-sm sm:text-base max-w-xl mx-auto">
            Scroll down to watch elements insert into your restaurant house step by step.
          </p>
        </div>

        {/* Step Indicator Tabs */}
        <div className="flex items-center justify-center gap-2 sm:gap-4 mb-8">
          {[
            { step: 1, label: "1. Tables & Floor", icon: LayoutGrid },
            { step: 2, label: "2. Dishes Flying In", icon: Utensils },
            { step: 3, label: "3. Kitchen KDS", icon: ChefHat },
            { step: 4, label: "4. Live Analytics", icon: TrendingUp },
          ].map((s) => (
            <button
              key={s.step}
              onClick={() => setActiveStep(s.step)}
              className={`flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 ${
                activeStep === s.step
                  ? "bg-[#2ec4b6] text-black shadow-[0_0_15px_rgba(46,196,182,0.4)] scale-105"
                  : activeStep > s.step
                  ? "bg-gray-900 text-[#2ec4b6] border border-[#2ec4b6]/30"
                  : "bg-gray-900/60 text-gray-500 border border-gray-800"
              }`}
            >
              <s.icon size={16} />
              <span className="hidden sm:inline">{s.label}</span>
              <span className="sm:hidden">Step {s.step}</span>
              {activeStep > s.step && <Check size={14} className="text-[#2ec4b6]" />}
            </button>
          ))}
        </div>

        {/* The House Stage Container */}
        <div className="max-w-4xl mx-auto w-full bg-[#dfd3c3] p-4 sm:p-6 rounded-[2.5rem] shadow-2xl border border-white/10 relative overflow-hidden">
          <div className="bg-[#090909] rounded-[2rem] p-6 sm:p-8 relative min-h-[420px] flex flex-col justify-between overflow-hidden">
            
            {/* Restaurant House Roof Bar */}
            <div className="flex items-center justify-between border-b border-gray-800 pb-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center text-orange-400 border border-gray-800 shadow-md">
                  <Store size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">ServIQ Restaurant House</h3>
                  <p className="text-[11px] text-[#2ec4b6] font-medium flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#2ec4b6] animate-ping" /> Stage {activeStep} of 4 Active
                  </p>
                </div>
              </div>

              <div className="text-xs bg-black px-3 py-1.5 rounded-full border border-gray-800 text-gray-400">
                Scroll to animate ↓
              </div>
            </div>

            {/* STAGE CONTENT DISPLAY */}
            <div className="flex-1 relative flex flex-col justify-center space-y-4">
              
              {/* ITEM 1: Floor & Tables (Appears from Step 1 onwards) */}
              <div className={`transition-all duration-700 transform ${
                activeStep >= 1 ? "opacity-100 translate-y-0 scale-100" : "opacity-0 -translate-y-8 scale-90"
              }`}>
                <div className="bg-black/80 border border-gray-800 rounded-2xl p-4 shadow-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                      <LayoutGrid size={14} /> Smart Floor & Table Assignment
                    </span>
                    <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-bold">Floor Loaded</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-gray-900 p-2.5 rounded-xl text-center border border-gray-800">
                      <span className="text-[10px] text-gray-400 block">Table 01</span>
                      <span className="text-xs font-bold text-[#2ec4b6]">Available</span>
                    </div>
                    <div className="bg-gray-900 p-2.5 rounded-xl text-center border border-[#2ec4b6]/50 shadow-[0_0_10px_rgba(46,196,182,0.2)]">
                      <span className="text-[10px] text-gray-400 block">Table 02</span>
                      <span className="text-xs font-bold text-orange-400">Occupied</span>
                    </div>
                    <div className="bg-gray-900 p-2.5 rounded-xl text-center border border-gray-800">
                      <span className="text-[10px] text-gray-400 block">Table 03</span>
                      <span className="text-xs font-bold text-[#2ec4b6]">Available</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ITEM 2: Dishes Flying Into Table 02 (Appears at Step 2 onwards) */}
              <div className={`transition-all duration-700 transform ${
                activeStep >= 2 ? "opacity-100 translate-x-0 scale-100" : "opacity-0 translate-x-12 scale-90"
              }`}>
                <div className="bg-black/80 border border-amber-500/30 rounded-2xl p-4 shadow-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      <Utensils size={14} /> Dishes Inserting into Table 02
                    </span>
                    <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full font-bold">Serving Now 🍕</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-900 p-2.5 rounded-xl flex items-center gap-2 border border-gray-800">
                      <span className="text-lg">🍕</span>
                      <div>
                        <p className="text-xs font-bold text-white">Artisan Pizza</p>
                        <p className="text-[9px] text-gray-400">Table 02 • $24</p>
                      </div>
                    </div>
                    <div className="bg-gray-900 p-2.5 rounded-xl flex items-center gap-2 border border-gray-800">
                      <span className="text-lg">🍷</span>
                      <div>
                        <p className="text-xs font-bold text-white">Vintage Wine</p>
                        <p className="text-[9px] text-gray-400">Table 02 • $18</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ITEM 3: Kitchen Display System (Appears at Step 3 onwards) */}
              <div className={`transition-all duration-700 transform ${
                activeStep >= 3 ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-8 scale-90"
              }`}>
                <div className="bg-black/80 border border-purple-500/30 rounded-2xl p-4 shadow-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                      <ChefHat size={16} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">Kitchen Display System (KDS)</p>
                      <p className="text-[10px] text-gray-400">Chef Queue Order #104 in progress</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#2ec4b6] bg-[#2ec4b6]/10 px-2.5 py-1 rounded-full">
                    Timer: 3m 45s
                  </span>
                </div>
              </div>

              {/* ITEM 4: Real-time Analytics (Appears at Step 4) */}
              <div className={`transition-all duration-700 transform ${
                activeStep >= 4 ? "opacity-100 scale-100" : "opacity-0 scale-90"
              }`}>
                <div className="bg-gradient-to-r from-gray-900 to-black border border-[#2ec4b6] rounded-2xl p-4 shadow-[0_0_20px_rgba(46,196,182,0.3)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp size={18} className="text-[#2ec4b6]" />
                    <span className="text-xs font-bold text-white">Live AI Revenue Analytics</span>
                  </div>
                  <span className="text-base font-black text-[#2ec4b6]">+$1,587.00 (Today)</span>
                </div>
              </div>

            </div>

            {/* Bottom Scroll Prompt */}
            <div className="pt-4 text-center">
              <span className="text-[11px] text-gray-500">
                {activeStep < 4 ? `Scroll down to unlock Step ${activeStep + 1}` : "🎉 Restaurant fully operating with ServIQ!"}
              </span>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
