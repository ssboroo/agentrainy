"use client";

import { CheckoutProvider } from "@/components/checkout-provider";
import { DemoDownload } from "@/components/demo-download";
import { Features } from "@/components/features";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/hero";
import { Nav } from "@/components/nav";
import { Business, Pricing } from "@/components/pricing";
import { RainyDiveDemo } from "@/components/rainy-dive-demo";
import { RainyLensDemo } from "@/components/rainy-lens-demo";
import { SmoothScroll } from "@/components/smooth-scroll";
import { MonolithBackdrop } from "@/components/monolith-backdrop";

export function SiteShell() {
  return (
    <CheckoutProvider>
      <div className="site-canvas min-h-screen">
        <SmoothScroll />
        <MonolithBackdrop />
        <Nav />
        <main id="content">
          <Hero />
          <Features />
          <RainyDiveDemo />
          <RainyLensDemo />
          <DemoDownload />
          <Pricing />
          <Business />
        </main>
        <Footer />
      </div>
    </CheckoutProvider>
  );
}
