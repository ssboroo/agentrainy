"use client";

import Link from "next/link";
import { Download, Sparkles } from "lucide-react";
import { RainCanvas } from "@/components/webgl/rain-canvas";
import { scrollToId } from "@/lib/lenis-store";

export function Hero() {
  return (
    <section className="hero-stage relative z-10">
      <div className="hero-grid">
        <div className="hero-copy">
          <p className="hero-eyebrow-pill">RAINY STUDIO · WINDOWS 10 / 11</p>
          <h1 className="display hero-title">
            <span>Хэлээд хийлгэ.</span>
            <span>Хараад ойлго.</span>
          </h1>
          <p className="hero-lead">
            RAINYDIVE дуу хоолойгоор Windows удирдана. RAINY LENS дурын программын цэсийг монгол
            болгоно. Оффлайн ажиллана — 3 хоног үнэгүй туршаарай.
          </p>

          <div className="hero-actions">
            <Link
              href="/#download"
              className="btn-primary"
              onClick={(event) => {
                event.preventDefault();
                window.history.replaceState(null, "", "/#download");
                scrollToId("download");
              }}
            >
              <Download className="h-4 w-4" />
              <span>3 хоног үнэгүй татах</span>
            </Link>
            <Link
              href="/#rainydive"
              className="btn-ghost"
              onClick={(event) => {
                event.preventDefault();
                window.history.replaceState(null, "", "/#rainydive");
                scrollToId("rainydive");
              }}
            >
              <Sparkles className="h-4 w-4" />
              <span>Интерфэйс турших</span>
            </Link>
          </div>
        </div>

        <div className="hero-webgl-stage" aria-hidden="true">
          <RainCanvas />
        </div>
      </div>
    </section>
  );
}
