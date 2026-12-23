"use client";

import {
  UtensilsCrossed,
  LayoutGrid,
  QrCode,
  ClipboardList,
  ChefHat,
  Package,
  BarChart3,
  Bot,
} from "lucide-react";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";

const features = [
  {
    icon: UtensilsCrossed,
    title: "Menu Management",
    description: "Create and manage digital menus with categories, pricing, and beautiful item cards.",
    color: "from-orange-500 to-red-500",
  },
  {
    icon: LayoutGrid,
    title: "Table Management",
    description: "Visual floor plan, real-time table status tracking, and smart seating assignments.",
    color: "from-blue-500 to-cyan-500",
  },
  {
    icon: QrCode,
    title: "QR Code Ordering",
    description: "Let customers scan, browse, and order directly from their phones. Zero contact.",
    color: "from-purple-500 to-pink-500",
  },
  {
    icon: ClipboardList,
    title: "Order Tracking",
    description: "Real-time order pipeline from placement to delivery with live status updates.",
    color: "from-green-500 to-emerald-500",
  },
  {
    icon: ChefHat,
    title: "Kitchen Display",
    description: "Dedicated kitchen dashboard with priority queuing, timers, and order management.",
    color: "from-amber-500 to-orange-500",
  },
  {
    icon: Package,
    title: "Inventory Control",
    description: "Track stock levels, get low-stock alerts, and manage supplier orders seamlessly.",
    color: "from-teal-500 to-green-500",
  },
  {
    icon: BarChart3,
    title: "Analytics & Reports",
    description: "Deep insights into revenue, popular items, peak hours, and operational efficiency.",
    color: "from-indigo-500 to-violet-500",
  },
  {
    icon: Bot,
    title: "AI Assistant",
    description: "AI-powered recommendations for menu optimization, demand forecasting, and more.",
    color: "from-rose-500 to-pink-500",
  },
];

function FeatureCard({ feature, index }: { feature: typeof features[0]; index: number }) {
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>({ threshold: 0.1 });

  return (
    <div
      ref={ref}
      className={`group relative p-6 rounded-[2rem] border border-gray-800/80 bg-[#090909] hover:border-[#2ec4b6]/50 shadow-xl transition-all duration-700 hover:-translate-y-1 ${
        isVisible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-12 scale-95"
      }`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
        <feature.icon size={22} className="text-white" />
      </div>
      <h3 className="font-bold text-white text-lg mb-2">{feature.title}</h3>
      <p className="text-sm text-gray-400 leading-relaxed">{feature.description}</p>
    </div>
  );
}

export function FeaturesSection() {
  const { ref: headingRef, isVisible: headingVisible } = useScrollReveal<HTMLDivElement>();

  return (
    <section id="features" className="py-20 lg:py-32 bg-gray-950 text-white relative">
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
            Everything Your Restaurant Needs
          </h2>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            A complete suite of tools designed to digitize and optimize every aspect
            of your restaurant operations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => (
            <FeatureCard key={feature.title} feature={feature} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
