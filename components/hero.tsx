"use client";

import type { DiveDemo } from "./rainydive/dive-app";
import type { LensDemo } from "./rainylens/lens-app";
import Link from "next/link";
import { Download, Sparkles } from "lucide-react";
import { FitBox } from "@/components/fit-box";
import { RainyDiveMainCard } from "@/components/rainydive/main-card";
import { RainyDivePill } from "@/components/rainydive/pill";
import { RainyLensMini, RainyLensPanel } from "@/components/rainylens/panel";
import { scrollToId } from "@/lib/lenis-store";

export function Hero({ dive, lens }: { dive: DiveDemo; lens: LensDemo }) {
  const { card, setWindowMode } = dive;
  function openDive(mode: DiveDemo["windowMode"]) {
    setWindowMode(mode);
    scrollToId("rainydive");
  }

  return (
    <section className="hero-stage relative z-10">
      <div className="hero-centered">
        {/* Floating centered editorial typography — no white box around hero text */}
        <div className="hero-header">
          <p className="hero-eyebrow-pill">RAINY STUDIO · WINDOWS 10 / 11</p>
          <h1 className="display hero-title">
            <span>Хэлээд хийлгэ.</span>
            <span>Хараад ойлго.</span>
          </h1>
          <p className="hero-lead">
            Дуу хоолойгоороо удирд. Дэлгэцээ монголоор унш.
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

        {/* Centerpiece: Side-by-side showcase of the 2 REAL desktop app faces */}
        <div className="hero-faces-stage" aria-label="RAINYDIVE болон RAINY LENS бодит интерфэйсүүд">
          {/* Left: Real RAINYDIVE card + dark Rainy Capsule */}
          <div className="hero-face-wrap hero-face-left">
            <div className="hero-face-shell">
              <div className="hero-face-inner">
                <FitBox width={436} className="mx-auto">
                  <RainyDiveMainCard
                    {...card}
                    onMinimizeToPill={() => openDive("pill")}
                    onOpenSettings={() => openDive("settings")}
                  />
                </FitBox>
              </div>
              <div className="hero-face-badge-left">
                <RainyDivePill
                  listening={card.state.listening}
                  bars={card.state.bars}
                  onExpandToCard={() => openDive("card")}
                  onToggleListen={(event) => {
                    event.stopPropagation();
                    card.onToggleListen();
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right: Real RAINY LENS card + dark Rainy Mini capsule */}
          <div className="hero-face-wrap hero-face-right">
            <div className="hero-face-shell">
              <div className="hero-face-inner">
                <FitBox width={436} height={452} className="mx-auto">
                  <RainyLensPanel {...lens} />
                </FitBox>
              </div>
              <div className="hero-face-badge-right">
                <RainyLensMini
                  power={lens.power}
                  lang={lens.lang}
                  onOpen={() => scrollToId("rainy-lens")}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
