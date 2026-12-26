"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Sparkles } from "lucide-react";
import { FitBox } from "@/components/fit-box";
import { RainyDiveMainCard, type DiveCardState } from "@/components/rainydive/main-card";
import { RainyDivePill } from "@/components/rainydive/pill";
import { RainyLensMini, RainyLensPanel } from "@/components/rainylens/panel";
import { scrollToId } from "@/lib/lenis-store";

const HERO_LIVE_BARS = [
  0.18, 0.28, 0.44, 0.62, 0.38, 0.76, 0.88, 0.64, 0.94, 0.78, 0.86, 0.6, 0.82, 0.7, 0.9, 0.66,
  0.74, 0.48, 0.58, 0.36, 0.42, 0.26, 0.2, 0.14,
];

/** Shared showcase size so both product cards render as a matching pair. */
const HERO_CARD_WIDTH = 436;
const HERO_CARD_HEIGHT = 452;

export function Hero() {
  // Real interactive RAINYDIVE state right in the Hero
  const [diveState, setDiveState] = useState<DiveCardState>({
    mode: "offline",
    listening: true,
    emergency_stopped: false,
    agent_state: "ready",
    pending_approval: null,
    bars: HERO_LIVE_BARS,
  });
  const [diveResult, setDiveResult] = useState<string | null>(
    "Тооны машинаа нээ · 4 мс (Офлайн)",
  );

  // Real interactive RAINY LENS state right in the Hero
  const [lensPower, setLensPower] = useState(true);
  const [lensLang, setLensLang] = useState(0);
  const [lensMode, setLensMode] = useState(0);

  const toggleDiveListen = () => {
    setDiveState((prev) => {
      const listening = !prev.listening;
      return {
        ...prev,
        listening,
        agent_state: listening ? "running" : "ready",
        bars: listening ? HERO_LIVE_BARS : Array(24).fill(0),
      };
    });
  };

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
            RAINYDIVE дуу хоолойгоор Windows удирдана. RAINY LENS дурын программын цэсийг монгол
            болгоно. Оффлайн ажиллана — 3 хоног үнэгүй туршаарай.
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
                <FitBox width={HERO_CARD_WIDTH} height={HERO_CARD_HEIGHT} className="mx-auto">
                  <RainyDiveMainCard
                    state={diveState}
                    lastResult={diveResult}
                    onDismissResult={() => setDiveResult(null)}
                    onMinimizeToPill={() => scrollToId("rainydive")}
                    onOpenSettings={() => scrollToId("rainydive")}
                    onToggleMode={() =>
                      setDiveState((prev) => ({
                        ...prev,
                        mode: prev.mode === "offline" ? "cloud_agent" : "offline",
                      }))
                    }
                    onToggleListen={toggleDiveListen}
                    onRunCommand={async (cmd) => {
                      setDiveResult(`Офлайн команд гүйцэтгэлээ: «${cmd}»`);
                    }}
                    onApprove={async () => {}}
                    onCancelApproval={async () => {}}
                    onEmergencyStop={async () => {
                      setDiveState((prev) => ({
                        ...prev,
                        listening: false,
                        emergency_stopped: true,
                        bars: Array(24).fill(0),
                      }));
                    }}
                    onResetStop={async () => {
                      setDiveState((prev) => ({
                        ...prev,
                        listening: true,
                        emergency_stopped: false,
                        bars: HERO_LIVE_BARS,
                      }));
                    }}
                  />
                </FitBox>
              </div>
              <div className="hero-face-badge-left">
                <RainyDivePill
                  listening={diveState.listening}
                  bars={diveState.bars}
                  onExpandToCard={() => scrollToId("rainydive")}
                  onToggleListen={(event) => {
                    event.stopPropagation();
                    toggleDiveListen();
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right: Real RAINY LENS card + dark Rainy Mini capsule */}
          <div className="hero-face-wrap hero-face-right">
            <div className="hero-face-shell">
              <div className="hero-face-inner">
                <FitBox width={HERO_CARD_WIDTH} height={HERO_CARD_HEIGHT} className="mx-auto">
                  <RainyLensPanel
                    power={lensPower}
                    lang={lensLang}
                    mode={lensMode}
                    ocr={true}
                    ai={false}
                    onTogglePower={() => setLensPower((value) => !value)}
                    onCycleLang={() => setLensLang((value) => (value + 1) % 3)}
                    onMode={setLensMode}
                  />
                </FitBox>
              </div>
              <div className="hero-face-badge-right">
                <RainyLensMini
                  power={lensPower}
                  lang={lensLang}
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
