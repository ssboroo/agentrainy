"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { lenisStore, scrollToId } from "@/lib/lenis-store";
import { focusFromScroll, sceneState } from "@/lib/scene-state";

export function SmoothScroll() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sceneState.reducedMotion = reduced;

    const onPointer = (event: PointerEvent) => {
      sceneState.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    if (reduced) {
      const onScroll = () => {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        sceneState.scroll = window.scrollY / max;
        sceneState.focus = focusFromScroll(sceneState.scroll);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      const scrollToHash = () => {
        const id = window.location.hash.replace("#", "");
        if (id) scrollToId(id);
      };
      window.addEventListener("hashchange", scrollToHash);
      if (window.location.hash) requestAnimationFrame(scrollToHash);
      return () => {
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("hashchange", scrollToHash);
      };
    }

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.085,
      smoothWheel: true,
    });
    lenisStore.current = lenis;

    const scrollToHash = () => {
      const id = window.location.hash.replace("#", "");
      if (id) scrollToId(id);
    };

    lenis.on("scroll", ({ progress }) => {
      sceneState.scroll = progress;
      sceneState.focus = focusFromScroll(progress);
    });

    window.addEventListener("hashchange", scrollToHash);
    if (window.location.hash) requestAnimationFrame(scrollToHash);

    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("hashchange", scrollToHash);
      lenisStore.current = null;
      lenis.destroy();
    };
  }, []);

  return null;
}
