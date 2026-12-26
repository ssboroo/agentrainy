"use client";

import { CheckoutProvider } from "@/components/checkout-provider";
import { DemoDownload } from "@/components/demo-download";
import { Features } from "@/components/features";
import { Footer } from "@/components/footer";
import { useDiveDemo } from "./rainydive/dive-app";
import { useLensDemo } from "./rainylens/lens-app";
import { Hero } from "@/components/hero";
import { Nav } from "@/components/nav";
import { Business, Pricing } from "@/components/pricing";
import { QPayModal } from "@/components/qpay-modal";
import { RainyDiveDemo } from "@/components/rainy-dive-demo";
import { RainyLensDemo } from "@/components/rainy-lens-demo";
import { SmoothScroll } from "@/components/smooth-scroll";
import { RainCanvas } from "@/components/webgl/rain-canvas";

export function SiteShell() {
  const dive = useDiveDemo();
  const lens = useLensDemo();
  return (
    <CheckoutProvider>
      <SmoothScroll />
      <RainCanvas />
      <div className="site-canvas min-h-screen">
        <Nav />
        <main id="content">
          <Hero dive={dive} lens={lens} />
          <Features />
          <RainyDiveDemo demo={dive} />
          <RainyLensDemo demo={lens} />
          <DemoDownload />
          <Pricing />
          <Business />
        </main>
        <Footer />
        <QPayModal />
      </div>
    </CheckoutProvider>
  );
}
