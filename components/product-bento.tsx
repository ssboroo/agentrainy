"use client";

import { useState } from "react";
import { FitBox } from "@/components/fit-box";
import { RainyDiveMainCard, type DiveCardState } from "@/components/rainydive/main-card";
import { RainyDivePill } from "@/components/rainydive/pill";
import { RainyLensMini, RainyLensPanel } from "@/components/rainylens/panel";
import { scrollToId } from "@/lib/lenis-store";

const HERO_LIVE_BARS = [
  0.18, 0.28, 0.44, 0.62, 0.38, 0.76, 0.88, 0.64, 0.94, 0.78, 0.86, 0.6, 0.82, 0.7, 0.9, 0.66,
  0.74, 0.48, 0.58, 0.36, 0.42, 0.26, 0.2, 0.14,
];

const CARD_WIDTH = 436;
const CARD_HEIGHT = 452;

export function ProductBento() {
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
    <section className="bento-stage relative z-10" aria-label="RAINYDIVE болон RAINY LENS бодит интерфэйсүүд">
      <div className="bento-grid">
        <article className="bento-card">
          <div className="bento-card-head">
            <p className="hero-index">RAINYDIVE</p>
            <h2 className="display bento-title">Дуу хоолойгоор удирдах</h2>
          </div>
          <div className="hero-face-wrap">
            <div className="hero-face-shell">
              <div className="hero-face-inner">
                <FitBox width={CARD_WIDTH} height={CARD_HEIGHT} className="mx-auto">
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
        </article>

        <article className="bento-card">
          <div className="bento-card-head">
            <p className="hero-index">RAINY LENS</p>
            <h2 className="display bento-title">Программын цэс орчуулах</h2>
          </div>
          <div className="hero-face-wrap">
            <div className="hero-face-shell">
              <div className="hero-face-inner">
                <FitBox width={CARD_WIDTH} height={CARD_HEIGHT} className="mx-auto">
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
        </article>
      </div>
    </section>
  );
}
