"use client";

import { LENS_LANGS, LENS_MODES, type LensMode } from "@/lib/lens-terms";
import { LensGear, LensMark } from "./mark";

export function RainyLensPanel({
  power,
  mode,
  lang,
  ocr,
  ai,
  onTogglePower,
  onMode,
  onCycleLang,
}: {
  power: boolean;
  mode: number;
  lang: number;
  ocr: boolean;
  ai: boolean;
  onTogglePower: () => void;
  onMode: (mode: number) => void;
  onCycleLang: () => void;
}) {
  const blue = power ? "#0565ff" : "#8196ab";
  const status = power ? "Идэвхтэй" : "Унтраалттай";
  const extras = `OCR ${ocr ? "асаалттай" : "унтраалттай"}  ·  AI ${ai ? "асаалттай" : "унтраалттай"}`;

  return (
    <div className="lens-panel" data-rainylens-panel>
      <div className="lens-panel-glint" />
      <div className="lens-panel-rule" />
      <div className="lens-panel-head">
        <LensMark />
        <div className="lens-wordmark">
          <span>RAINY</span>
          <span>LENS</span>
        </div>
        <span className="lens-gear">
          <LensGear />
        </span>
      </div>

      <button
        type="button"
        className="lens-power"
        style={{ background: blue }}
        onClick={onTogglePower}
        aria-pressed={power}
        aria-label={status}
      >
        <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
          <path
            d="M36 10V40 M19 18 A31 31 0 1 0 53 18"
            fill="none"
            stroke="white"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <p className="lens-status">{status}</p>
      <p className="lens-extras">{extras}</p>

      <button type="button" className="lens-lang" onClick={onCycleLang}>
        <span>{LENS_LANGS[lang].name}</span>
        <span className="lens-caret" />
        <span className="lens-arrow">→</span>
        <span>Монгол</span>
      </button>

      <div className="lens-modes" role="tablist" aria-label="Орчуулгын горим">
        <span
          className="lens-mode-thumb"
          style={{ transform: `translateX(${mode * 124}px)` }}
        />
        {LENS_MODES.map((label, index) => (
          <button
            type="button"
            key={label}
            role="tab"
            aria-selected={mode === index}
            className={mode === index ? "is-active" : ""}
            onClick={() => onMode(index)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function RainyLensMini({
  power,
  lang,
  onOpen,
}: {
  power: boolean;
  lang: number;
  onOpen: () => void;
}) {
  const blue = power ? "#0565ff" : "#8196ab";
  return (
    <button type="button" className="lens-mini" onClick={onOpen} data-rainylens-mini>
      <LensMark color="#ffffff" size={28} />
      <span className="lens-mini-rule" />
      <span className="lens-mini-lang">
        {LENS_LANGS[lang].code} → MN
      </span>
      <span className="lens-mini-dot" style={{ background: blue }} />
      <LensGear color="#ffffff" />
    </button>
  );
}

export type { LensMode };
