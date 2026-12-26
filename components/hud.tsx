"use client";

import { useEffect, useRef } from "react";
import { sceneState } from "@/lib/scene-state";

const LABELS: Record<string, string> = {
  hero: "RAINY STUDIO",
  dive: "RAINYDIVE",
  lens: "RAINY LENS",
  download: "DEMO",
  price: "STUDIO",
};

export function Hud() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    let raf = 0;
    const tick = () => {
      node.style.setProperty("--hud-scroll", sceneState.scroll.toFixed(4));
      node.dataset.focus = sceneState.focus;
      const label = node.querySelector("[data-hud-label]");
      if (label) label.textContent = LABELS[sceneState.focus] ?? "RAINY STUDIO";
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={root} className="site-hud" aria-hidden="true">
      <div className="site-hud-rail">
        <span className="site-hud-kicker">NOW FORMING</span>
        <span data-hud-label>RAINY STUDIO</span>
      </div>
      <div className="site-hud-progress">
        <span />
      </div>
    </div>
  );
}
