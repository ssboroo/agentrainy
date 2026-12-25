"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { lenisStore, scrollToId } from "@/lib/lenis-store";
import { focusFromScroll, sceneState } from "@/lib/scene-state";

export function SmoothScroll() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    sceneState.reducedMotion = media.matches;

    const onPointer = (event: PointerEvent) => {
      sceneState.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    let lastY = window.scrollY;
    const syncNativeScroll = () => {
      const y = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, y / maxScroll));
      const delta = y - lastY;
      lastY = y;

      sceneState.scroll = progress;
      sceneState.focus = focusFromScroll(progress);
      if (Math.abs(delta) > 0.2) {
        sceneState.velocity = Math.max(-60, Math.min(60, delta * 0.45));
        sceneState.spinTarget += delta * 0.0055;
        sceneState.splashEnergy = Math.min(1.6, sceneState.splashEnergy + Math.abs(delta) * 0.014);
      }
    };

    window.addEventListener("scroll", syncNativeScroll, { passive: true });

    if (media.matches) {
      return () => {
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("scroll", syncNativeScroll);
      };
    }

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });
    lenisStore.current = lenis;

    const scrollToHash = () => {
      const id = window.location.hash.replace("#", "");
      if (id) scrollToId(id);
    };

    lenis.on("scroll", ({ progress, velocity }) => {
      sceneState.scroll = progress;
      sceneState.focus = focusFromScroll(progress);
      sceneState.velocity = velocity;
      if (Math.abs(velocity) > 0.1) {
        sceneState.spinTarget += velocity * 0.0038;
        sceneState.splashEnergy = Math.min(1.6, sceneState.splashEnergy + Math.abs(velocity) * 0.028);
      }
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    window.addEventListener("hashchange", scrollToHash);
    if (window.location.hash) requestAnimationFrame(scrollToHash);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", syncNativeScroll);
      window.removeEventListener("hashchange", scrollToHash);
      lenisStore.current = null;
      lenis.destroy();
    };
  }, []);

  return null;
}
