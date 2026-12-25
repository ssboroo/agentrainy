"use client";

import { useEffect, useRef } from "react";
import { sceneState } from "@/lib/scene-state";

/**
 * RAINY STUDIO signature backdrop: the embossed alabaster monolith wall with the
 * faceted sapphire crystal drop. Fixed behind the page, with a gentle pointer
 * parallax and a slow scroll drift so the architecture feels three-dimensional.
 * Past the hero it dissolves into the warm alabaster page palette.
 */
export function MonolithBackdrop() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let raf = 0;
    let running = true;

    const apply = () => {
      const hero = document.querySelector<HTMLElement>(".hero-stage");
      const heroHeight = hero ? hero.offsetHeight + hero.offsetTop : window.innerHeight;
      const y = window.scrollY;
      // 0 at top → 1 once the hero has mostly scrolled away.
      const fade = Math.min(1, Math.max(0, (y - heroHeight * 0.35) / (heroHeight * 0.6)));
      el.style.setProperty("--wall-fade", fade.toFixed(3));
      el.style.setProperty("--wall-scroll", Math.min(y, heroHeight).toFixed(1));
      el.style.setProperty("--wall-px", current.x.toFixed(4));
      el.style.setProperty("--wall-py", current.y.toFixed(4));
    };

    const loop = () => {
      if (!running) return;
      if (!sceneState.reducedMotion) {
        target.x = sceneState.pointerX;
        target.y = sceneState.pointerY;
      } else {
        target.x = 0;
        target.y = 0;
      }
      current.x += (target.x - current.x) * 0.06;
      current.y += (target.y - current.y) * 0.06;
      apply();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className="monolith-stage" aria-hidden="true">
      <div className="monolith-frame">
        <picture>
          <source srcSet="/images/rainy-studio-wall.webp" type="image/webp" />
          <img
            className="monolith-photo"
            src="/images/rainy-studio-wall.jpg"
            alt=""
            decoding="async"
            fetchPriority="high"
          />
        </picture>
        <span className="monolith-caustic" />
        <span className="monolith-glint monolith-glint-a" />
        <span className="monolith-glint monolith-glint-b" />
        <span className="monolith-glint monolith-glint-c" />
      </div>
      <div className="monolith-veil" />
      <div className="monolith-scroll-fade" />
    </div>
  );
}
