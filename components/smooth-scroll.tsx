"use client";

import { useEffect } from "react";
import { scrollToId } from "@/lib/lenis-store";
import { sceneState } from "@/lib/scene-state";

export function SmoothScroll() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    sceneState.reducedMotion = media.matches;

    const onPointer = (event: PointerEvent) => {
      sceneState.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };

    const scrollToHash = () => {
      const id = window.location.hash.replace("#", "");
      if (id) scrollToId(id);
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("hashchange", scrollToHash);
    if (window.location.hash) requestAnimationFrame(scrollToHash);

    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, []);

  return null;
}
