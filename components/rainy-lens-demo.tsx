"use client";

import { Download } from "lucide-react";
import { RainyLensApp, type LensDemo } from "@/components/rainylens/lens-app";

export function RainyLensDemo({ demo }: { demo: LensDemo }) {
  return (
    <section id="rainy-lens" className="product-stage product-stage-lens relative z-10">
      <div className="product-stage-copy copy-plate h-full">
        <div className="lens-copy-grid">
          <div>
            <p className="hero-index">04 — БОДИТ ИНТЕРФЭЙС · RAINY LENS</p>
            <h2 className="display editorial-title">RAINY LENS</h2>
            <p>
              Цэнхэр асаах товч, Auto · Hover · Region горимууд болон «Rainy Mini» хөвөгч капсулыг
              хажуугийн Word цонх дээр шууд туршиж үзээрэй.
            </p>
          </div>
          <div className="stage-download-row stage-download-end">
            <a href="/api/download?product=rainy-lens" download className="btn-ink">
              <Download className="h-4 w-4" />
              <span>RAINY LENS татах · 3 хоног үнэгүй</span>
            </a>
            <span className="stage-download-note">Windows 10 / 11 (64-bit) · 72 цагийн бүрэн демо</span>
          </div>
        </div>
      </div>
      <div className="product-stage-window">
        <RainyLensApp demo={demo} />
      </div>
    </section>
  );
}
