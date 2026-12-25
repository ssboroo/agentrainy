"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

const RainWorld = dynamic(() => import("./rain-world").then((mod) => mod.RainWorld), {
  ssr: false,
  loading: () => <div className="webgl-fallback" aria-hidden="true" />,
});

function detectWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }),
    );
  } catch {
    return false;
  }
}

function subscribe() {
  return () => undefined;
}

function getSnapshot() {
  return detectWebGL() ? "webgl" : "fallback";
}

function getServerSnapshot() {
  return "pending";
}

export function RainCanvas() {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (mode !== "webgl") {
    return <div className="webgl-fallback" data-webgl={mode} aria-hidden="true" />;
  }

  return <RainWorld />;
}
