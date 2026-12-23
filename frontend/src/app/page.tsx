"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HeroSection } from "@/components/landing/hero-section";
import { RestaurantScrollJourney } from "@/components/landing/restaurant-scroll-journey";
import { FeaturesSection } from "@/components/landing/features-section";
import { HowItWorks } from "@/components/landing/how-it-works";
import { CTASection } from "@/components/landing/cta-section";
import { SplashIntro } from "@/components/landing/splash-intro";

export default function LandingPage() {
  return (
    <SplashIntro>
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <RestaurantScrollJourney />
        <FeaturesSection />
        <HowItWorks />
        <CTASection />
      </main>
      <Footer />
    </SplashIntro>
  );
}
