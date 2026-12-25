"use client";

import { CheckoutProvider } from "@/components/checkout-provider";
import { Features } from "@/components/features";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { Nav } from "@/components/nav";
import { Business, Pricing } from "@/components/pricing";
import { QPayModal } from "@/components/qpay-modal";
import { RainyDiveDemo } from "@/components/rainy-dive-demo";
import { RainyLensDemo } from "@/components/rainy-lens-demo";
import { SmoothScroll } from "@/components/smooth-scroll";
import { RainCanvas } from "@/components/webgl/rain-canvas";

export function SiteShell() {
  return (
    <CheckoutProvider>
      <div className="site-canvas min-h-screen">
        <SmoothScroll />
        <RainCanvas />
        <Nav />
        <main id="content">
          <Hero />
          <Features />
          <RainyDiveDemo />
          <RainyLensDemo />
          <Pricing />
          <Business />
        </main>
        <Footer />
        <QPayModal />
      </div>
    </CheckoutProvider>
  );
}
