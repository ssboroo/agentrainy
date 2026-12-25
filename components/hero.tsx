"use client";

import Link from "next/link";
import { Download, Sparkles } from "lucide-react";
import { scrollToId } from "@/lib/lenis-store";

export function Hero() {
  return (
    <section className="hero-stage relative z-10">
      <div className="hero-grid">
        <div className="hero-copy copy-plate">
          <p className="hero-index">RAINY STUDIO · WINDOWS 10 / 11</p>
          <h1 className="display hero-title">
            <span>Хэлээд хийлгэ.</span>
            <span>Хараад ойлго.</span>
          </h1>
          <p className="hero-lead">
            RAINYDIVE дуу хоолойгоор Windows удирдана. RAINY LENS дурын программын цэсийг монгол
            болгоно. Хоёулаа оффлайн ажиллана — 1 хоног үнэгүй туршаарай.
          </p>

          <div className="hero-actions">
            <Link
              href="/#download"
              className="btn-ink"
              onClick={(event) => {
                event.preventDefault();
                window.history.replaceState(null, "", "/#download");
                scrollToId("download");
              }}
            >
              <Download className="h-4 w-4" />
              <span>1 хоног үнэгүй татах</span>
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

          <dl className="hero-meta">
            <div>
              <dt>RAINYDIVE · v2.1.0</dt>
              <dd>Монгол дуут агент · 1 хоног үнэгүй демо</dd>
            </div>
            <div>
              <dt>RAINY LENS · v1.0.0</dt>
              <dd>Программын цэс орчуулагч · 1 хоног үнэгүй демо</dd>
            </div>
          </dl>
        </div>

        {/* Open sculptural viewport for the massive spinning 3D Rainy water drop */}
        <div className="hero-sculpture-stage" aria-label="3D Rainy дусал">
          <div className="hero-float-chips">
            <a href="/api/download?product=rainydive" download className="hero-chip">
              <span className="hero-chip-dot is-blue" />
              <div>
                <strong>RAINYDIVE татах</strong>
                <span>Windows · 1 хоног үнэгүй</span>
              </div>
              <Download className="h-4 w-4 opacity-75" />
            </a>
            <a href="/api/download?product=rainy-lens" download className="hero-chip">
              <span className="hero-chip-dot is-cyan" />
              <div>
                <strong>RAINY LENS татах</strong>
                <span>Windows · 1 хоног үнэгүй</span>
              </div>
              <Download className="h-4 w-4 opacity-75" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
