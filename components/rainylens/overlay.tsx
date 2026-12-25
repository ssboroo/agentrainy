"use client";

import { LENS_CAPTIONS, type LensMode } from "@/lib/lens-terms";

export function RainyLensOverlay({
  power,
  mode,
  peek,
  hoverKey,
  region,
  onHover,
  onRegion,
}: {
  power: boolean;
  mode: LensMode;
  peek: boolean;
  hoverKey: string | null;
  region: "ribbon" | "file";
  onHover: (key: string | null) => void;
  onRegion: (region: "ribbon" | "file") => void;
}) {
  const ribbon = LENS_CAPTIONS.slice(0, 12);
  const fileMenu = LENS_CAPTIONS.slice(15);

  const labelFor = (item: { en: string; mn: string }, area: "ribbon" | "file") => {
    if (!power || peek) return item.en;
    if (mode === "Hover") return hoverKey === item.en ? item.mn : item.en;
    if (mode === "Region") return region === area ? item.mn : item.en;
    return item.mn;
  };

  return (
    <div className="lens-overlay" data-rainylens-overlay>
      <div className="lens-word-chrome">
        <div className="lens-word-title">
          <span>Document1 — Word</span>
          <span className="lens-word-dots">● ● ●</span>
        </div>
        <div
          className={`lens-word-ribbon ${mode === "Region" && region === "ribbon" ? "is-region" : ""}`}
          onClick={() => onRegion("ribbon")}
        >
          {ribbon.map((item) => (
            <button
              type="button"
              key={item.en}
              className="lens-word-tab"
              onMouseEnter={() => onHover(item.en)}
              onMouseLeave={() => onHover(null)}
            >
              {labelFor(item, "ribbon")}
            </button>
          ))}
        </div>
        <div
          className={`lens-word-file ${mode === "Region" && region === "file" ? "is-region" : ""}`}
          onClick={() => onRegion("file")}
        >
          {fileMenu.map((item) => (
            <button
              type="button"
              key={item.en}
              className="lens-word-item"
              onMouseEnter={() => onHover(item.en)}
              onMouseLeave={() => onHover(null)}
            >
              <span>{labelFor(item, "file")}</span>
              <span className="lens-word-en">{peek || !power ? "" : item.en}</span>
            </button>
          ))}
        </div>
        <div className="lens-word-page">
          <p>The quarterly report is ready for review.</p>
          <p>Save the file before you print the final copy.</p>
        </div>
      </div>
    </div>
  );
}
