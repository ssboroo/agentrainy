"use client";

import { useEffect, useState } from "react";
import { FitBox } from "@/components/fit-box";
import { LENS_MODES, type LensMode } from "@/lib/lens-terms";
import { RainyLensOverlay } from "./overlay";
import { RainyLensMini, RainyLensPanel } from "./panel";

export function RainyLensApp() {
  const [power, setPower] = useState(true);
  const [mode, setMode] = useState(0);
  const [lang, setLang] = useState(0);
  const [peek, setPeek] = useState(false);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [region, setRegion] = useState<"ribbon" | "file">("ribbon");
  const lensMode = LENS_MODES[mode] as LensMode;

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.altKey && event.key.toLowerCase() === "o") {
        event.preventDefault();
        setPeek(true);
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "o" || event.key === "Control" || event.key === "Alt") {
        setPeek(false);
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  return (
    <div className="lens-stage" data-rainylens-app>
      <div className="lens-stage-panel">
        <FitBox width={436} height={452} fill className="lens-fit">
          <RainyLensPanel
            power={power}
            mode={mode}
            lang={lang}
            ocr
            ai
            onTogglePower={() => setPower((value) => !value)}
            onMode={setMode}
            onCycleLang={() => setLang((value) => (value + 1) % 5)}
          />
        </FitBox>
      </div>
      <RainyLensOverlay
        power={power}
        mode={lensMode}
        peek={peek}
        hoverKey={hoverKey}
        region={region}
        onHover={setHoverKey}
        onRegion={setRegion}
      />
      <div className="lens-stage-windows">
        <FitBox width={392} height={66} className="lens-mini-fit">
          <RainyLensMini power={power} lang={lang} onOpen={() => setPower(true)} />
        </FitBox>
        <button
          type="button"
          className="lens-peek"
          onPointerDown={() => setPeek(true)}
          onPointerUp={() => setPeek(false)}
          onPointerLeave={() => setPeek(false)}
        >
          Ctrl+Alt+O · Дарж байгаад эх англи текстийг харах
        </button>
      </div>
    </div>
  );
}
