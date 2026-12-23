"use client";

import Link from "next/link";
import { ArrowRight, Sparkles, LayoutGrid } from "lucide-react";
import { useTheme } from "@/context/theme-context";

export function HeroSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section className={`relative pt-32 pb-20 lg:pt-40 lg:pb-32 overflow-hidden min-h-[90vh] flex flex-col justify-center transition-colors duration-500 ${
      isDark ? "bg-gray-950 text-white" : "bg-[#fefce8] text-gray-900"
    }`}>
      
      {/* Background Video Clip (Plays in both Dark & Light Modes) */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className={`absolute inset-0 w-full h-full object-cover z-0 pointer-events-none transition-all duration-700 ${
          isDark 
            ? "opacity-45 mix-blend-screen scale-105" 
            : "opacity-35 mix-blend-multiply scale-105"
        }`}
      >
        <source src="/This_is_the_character_surface.mp4" type="video/mp4" />
      </video>

      {/* Ambient Gradient Overlay (Adapts to Dark / Light Mode) */}
      <div className={`absolute inset-0 z-0 pointer-events-none transition-colors duration-500 ${
        isDark 
          ? "bg-gradient-to-b from-gray-950/90 via-gray-950/60 to-gray-950/95" 
          : "bg-gradient-to-b from-[#fefce8]/85 via-amber-100/40 to-[#fefce8]/90"
      }`} />

      {/* Ambient Glow Orbs */}
      <div className={`absolute top-20 left-1/2 -translate-x-1/2 w-[650px] h-[650px] rounded-full blur-[140px] pointer-events-none z-0 ${
        isDark ? "bg-orange-500/20" : "bg-orange-400/30"
      }`} />
      <div className={`absolute top-40 right-10 w-96 h-96 rounded-full blur-[120px] pointer-events-none z-0 ${
        isDark ? "bg-[#2ec4b6]/20" : "bg-amber-300/40"
      }`} />

      {/* Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center animate-bento-appear">
        
        {/* Top Badge */}
        <div className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold mb-8 backdrop-blur-md shadow-lg transition-all animate-slide-down ${
          isDark 
            ? "bg-orange-500/15 border border-orange-500/30 text-orange-400 shadow-orange-500/10" 
            : "bg-white/90 border border-orange-300 text-orange-700 shadow-amber-500/20"
        }`}>
          <Sparkles size={16} className="text-orange-500 animate-pulse" />
          AI-Powered Restaurant Management Portal
        </div>

        {/* Hero Title with Glow & Drop Shadow */}
        <h1 className={`text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-tight mb-6 ${
          isDark 
            ? "text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]" 
            : "text-gray-900 drop-shadow-[0_2px_8px_rgba(251,191,36,0.3)]"
        }`}>
          Run Your Restaurant
          <br />
          <span className="bg-gradient-to-r from-orange-500 via-amber-500 to-[#2ec4b6] bg-clip-text text-transparent filter drop-shadow-[0_0_25px_rgba(249,115,22,0.4)]">
            Like Never Before
          </span>
        </h1>

        {/* Subtitle */}
        <p className={`text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed font-semibold ${
          isDark ? "text-gray-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]" : "text-gray-800"
        }`}>
          ServIQ is the all-in-one management portal built for managers to evaluate progress, 
          streamline floor tables, handle orders, and boost restaurant revenue.
        </p>

        {/* Call to Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/register"
            className="group px-8 py-4 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold rounded-full shadow-2xl shadow-orange-500/40 transition-all duration-300 hover:scale-105 flex items-center gap-2"
          >
            Start Free Trial
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
          <a
            href="#features"
            className={`px-8 py-4 border backdrop-blur-md font-bold rounded-full transition-all duration-300 shadow-lg ${
              isDark
                ? "border-white/20 bg-black/40 text-white hover:bg-white/20"
                : "border-amber-300 bg-white/90 text-gray-900 hover:bg-amber-100/50"
            }`}
          >
            Explore Features
          </a>
        </div>

        {/* Feature Check Pills */}
        <div className={`mt-12 flex flex-wrap items-center justify-center gap-8 text-sm font-semibold ${
          isDark ? "text-gray-300" : "text-gray-800"
        }`}>
          <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-sm shadow-sm ${
            isDark ? "bg-black/40 border-white/10" : "bg-white/80 border-amber-300/80"
          }`}>
            <div className="w-2.5 h-2.5 bg-[#2ec4b6] rounded-full shadow-[0_0_10px_#2ec4b6]" />
            No credit card required
          </div>
          <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-sm shadow-sm ${
            isDark ? "bg-black/40 border-white/10" : "bg-white/80 border-amber-300/80"
          }`}>
            <div className="w-2.5 h-2.5 bg-[#2ec4b6] rounded-full shadow-[0_0_10px_#2ec4b6]" />
            Setup in 5 minutes
          </div>
          <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-sm shadow-sm ${
            isDark ? "bg-black/40 border-white/10" : "bg-white/80 border-amber-300/80"
          }`}>
            <div className="w-2.5 h-2.5 bg-[#2ec4b6] rounded-full shadow-[0_0_10px_#2ec4b6]" />
            Free forever plan
          </div>
        </div>

        {/* Floating Bento Preview Box */}
        <div className={`mt-16 max-w-5xl mx-auto p-4 sm:p-6 rounded-[2.5rem] shadow-2xl border transition-colors duration-500 animate-card-pop backdrop-blur-md ${
          isDark ? "bg-[#dfd3c3]/90 border-white/20" : "bg-[#f7c873]/90 border-amber-300/80"
        }`} style={{ animationDelay: '200ms' }}>
          <div className={`rounded-[2rem] p-6 text-left flex flex-col sm:flex-row items-center justify-between gap-6 transition-colors duration-500 ${
            isDark ? "bg-[#090909] text-white" : "bg-white text-gray-900 shadow-sm"
          }`}>
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg border ${
                isDark ? "bg-black text-[#2ec4b6] border-gray-800" : "bg-amber-100 text-orange-600 border-amber-200"
              }`}>
                <LayoutGrid size={24} />
              </div>
              <div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                  isDark ? "text-[#2ec4b6] bg-[#2ec4b6]/10" : "text-orange-600 bg-orange-100"
                }`}>New Bento Interface</span>
                <h3 className={`text-xl font-bold mt-1 ${isDark ? "text-white" : "text-gray-900"}`}>Smart Floor & Table Management</h3>
                <p className={`text-xs ${isDark ? "text-gray-400" : "text-gray-600"}`}>Real-time table status tracking with dark mode & light mode support.</p>
              </div>
            </div>

            <Link href="/login?demo=1" className="px-6 py-3 bg-[#2ec4b6] hover:bg-[#2ec4b6]/90 text-black text-sm font-bold rounded-xl shadow-lg shadow-[#2ec4b6]/20 transition-all hover:scale-105 shrink-0">
              Live Demo Access ⚡
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
