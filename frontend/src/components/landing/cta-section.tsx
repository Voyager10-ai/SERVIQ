"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";

export function CTASection() {
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>();

  return (
    <section className="py-20 lg:py-32 bg-gray-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center pointer-events-none" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#2ec4b6]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={ref}
          className={`bg-[#dfd3c3] p-4 sm:p-8 rounded-[2.5rem] shadow-2xl border border-white/10 text-center transition-all duration-700 ${
            isVisible
              ? "opacity-100 translate-y-0 scale-100"
              : "opacity-0 translate-y-16 scale-95"
          }`}
        >
          <div className="bg-[#090909] rounded-[2rem] p-8 sm:p-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#2ec4b6]/10 text-[#2ec4b6] border border-[#2ec4b6]/20 rounded-full text-xs font-bold uppercase tracking-wider mb-6">
              <Sparkles size={14} /> Start Scaling Today
            </div>
            
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-6 tracking-tight">
              Ready to Transform Your
              <br />
              <span className="bg-gradient-to-r from-orange-400 via-amber-400 to-[#2ec4b6] bg-clip-text text-transparent">
                Restaurant Operations?
              </span>
            </h2>
            <p className="text-base sm:text-lg text-gray-400 mb-10 max-w-2xl mx-auto">
              Join thousands of restaurants already using ServIQ to streamline their
              operations and deliver exceptional dining experiences.
            </p>
            <Link
              href="/register"
              className="group inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold rounded-full shadow-xl shadow-orange-500/20 transition-all duration-300 hover:scale-105"
            >
              Get Started for Free
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
