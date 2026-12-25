export type SceneFocus = "hero" | "dive" | "lens" | "download" | "price";

export const sceneState = {
  scroll: 0,
  velocity: 0,
  spinTarget: 0,
  splashEnergy: 0,
  pointerX: 0,
  pointerY: 0,
  focus: "hero" as SceneFocus,
  reducedMotion: false,
  webglReady: false,
};

export function focusFromScroll(progress: number): SceneFocus {
  if (progress < 0.2) return "hero";
  if (progress < 0.46) return "dive";
  if (progress < 0.7) return "lens";
  if (progress < 0.85) return "download";
  return "price";
}
