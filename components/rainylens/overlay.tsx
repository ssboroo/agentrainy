"use client";

import { LENS_CAPTIONS, type LensMode } from "@/lib/lens-terms";

const RIBBON_KEYS = ["File", "Home", "Insert", "Design", "Layout", "Review", "View", "Help"];
const SIDEBAR_KEYS = ["Save", "Save As", "Print", "Share", "Copy", "Paste", "Settings"];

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
  const ribbon = RIBBON_KEYS.map((k) => LENS_CAPTIONS.find((c) => c.en === k)!).filter(Boolean);
  const fileMenu = SIDEBAR_KEYS.map((k) => LENS_CAPTIONS.find((c) => c.en === k)!).filter(Boolean);

  const isTranslated = (en: string, area: "ribbon" | "file") => {
    if (!power || peek) return false;
    if (mode === "Hover") return hoverKey === en;
    if (mode === "Region") return region === area;
    return true;
  };

  const labelFor = (item: { en: string; mn: string }, area: "ribbon" | "file") =>
    isTranslated(item.en, area) ? item.mn : item.en;

  const badgeText = !power
    ? "RAINY LENS · Унтраалттай"
    : peek
      ? "Ctrl+Alt+O · Эх англи текст"
      : `RAINY LENS · ${mode} горим`;

  return (
    <div className="lens-overlay" data-rainylens-overlay>
      <div className="lens-word-chrome">
        <div className="lens-word-title">
          <div className="lens-word-app">
            <span className="lens-word-badge">W</span>
            <span>Улирлын_тайлан.docx — Word</span>
          </div>
          <div className="lens-word-controls" aria-hidden="true">
            <span>—</span>
            <span>□</span>
            <span>×</span>
          </div>
        </div>

        <div
          className={`lens-word-ribbon ${mode === "Region" && region === "ribbon" ? "is-region" : ""}`}
          onClick={() => onRegion("ribbon")}
        >
          {ribbon.map((item) => {
            const active = isTranslated(item.en, "ribbon");
            return (
              <button
                type="button"
                key={item.en}
                className={`lens-word-tab ${active ? "is-translated" : ""}`}
                onMouseEnter={() => onHover(item.en)}
                onMouseLeave={() => onHover(null)}
              >
                {labelFor(item, "ribbon")}
              </button>
            );
          })}
        </div>

        <div className="lens-word-body">
          <aside
            className={`lens-word-file ${mode === "Region" && region === "file" ? "is-region" : ""}`}
            onClick={() => onRegion("file")}
          >
            <div className="lens-word-file-head">ЦЭС / ACTIONS</div>
            {fileMenu.map((item) => {
              const active = isTranslated(item.en, "file");
              return (
                <button
                  type="button"
                  key={item.en}
                  className={`lens-word-item ${active ? "is-translated" : ""}`}
                  onMouseEnter={() => onHover(item.en)}
                  onMouseLeave={() => onHover(null)}
                >
                  <span>{labelFor(item, "file")}</span>
                  <span className="lens-word-en">{active ? item.en : ""}</span>
                </button>
              );
            })}
          </aside>

          <div className="lens-word-page">
            <div className="lens-word-status-pill">
              <span className={`lens-word-dot ${power && !peek ? "is-on" : ""}`} />
              <span>{badgeText}</span>
            </div>
            <div className="lens-word-sheet">
              <p className="lens-word-doc-kicker">Q4 EXECUTIVE SUMMARY</p>
              <h4>Quarterly Operations Review</h4>
              <p>
                The quarterly report is ready for final review. Verify all figures and save a copy
                before printing or sharing with the team.
              </p>
              <div className="lens-word-lines" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
            <p className="lens-word-hint">
              {mode === "Hover"
                ? "Хулганаар цэс дээр гүйлгэж орчуулгыг шалгаарай."
                : mode === "Region"
                  ? "Дээд тууз эсвэл зүүн цэс дээр дарж орчуулах бүсээ солино уу."
                  : "Англи цэс бүрийг эх программыг өөрчлөхгүйгээр монгол шошгоор харуулна."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
