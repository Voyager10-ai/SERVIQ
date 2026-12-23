"use client";

import { UserPlus, Settings, Rocket } from "lucide-react";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";

const steps = [
  {
    step: "01",
    icon: UserPlus,
    title: "Create Your Account",
    description: "Sign up in seconds with just your name and email. No credit card required.",
  },
  {
    step: "02",
    icon: Settings,
    title: "Set Up Your Restaurant",
    description: "Complete a quick onboarding with your restaurant details, hours, and preferences.",
  },
  {
    step: "03",
    icon: Rocket,
    title: "Go Live",
    description: "Access your dashboard and start managing orders, menus, tables, and more instantly.",
  },
];

function StepCard({ item, index }: { item: typeof steps[0]; index: number }) {
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>({ threshold: 0.15 });

  return (
    <div
      ref={ref}
      className={`relative text-center p-6 rounded-[2rem] bg-[#090909] border border-gray-800/80 shadow-xl transition-all duration-700 ${
        isVisible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-16 scale-95"
      }`}
      style={{ transitionDelay: `${index * 200}ms` }}
    >
      {index < steps.length - 1 && (
        <div className="hidden md:block absolute top-16 left-[65%] w-[70%] h-[2px] bg-gradient-to-r from-[#2ec4b6]/50 to-transparent z-10 pointer-events-none" />
      )}

      <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 mb-6 shadow-lg shadow-orange-500/20">
        <item.icon size={32} className="text-white" />
        <span className="absolute -top-2 -right-2 w-7 h-7 bg-black text-[#2ec4b6] border border-[#2ec4b6]/40 text-xs font-bold rounded-full flex items-center justify-center">
          {item.step}
        </span>
      </div>

      <h3 className="text-xl font-bold text-white mb-3">{item.title}</h3>
      <p className="text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">{item.description}</p>
    </div>
  );
}

export function HowItWorks() {
  const { ref: headingRef, isVisible: headingVisible } = useScrollReveal<HTMLDivElement>();

  return (
    <section id="how-it-works" className="py-20 lg:py-32 bg-gray-950 text-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={headingRef}
          className={`text-center mb-16 transition-all duration-700 ${
            headingVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-10"
          }`}
        >
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white mb-4 tracking-tight">
            Up and Running in Minutes
          </h2>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            Three simple steps to transform how you manage your restaurant.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((item, index) => (
            <StepCard key={item.step} item={item} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
