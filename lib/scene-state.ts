export type SceneFocus = "hero" | "dive" | "lens" | "price";

export const sceneState = {
  scroll: 0,
  pointerX: 0,
  pointerY: 0,
  focus: "hero" as SceneFocus,
  reducedMotion: false,
  webglReady: false,
};

export function focusFromScroll(progress: number): SceneFocus {
  if (progress < 0.22) return "hero";
  if (progress < 0.48) return "dive";
  if (progress < 0.72) return "lens";
  return "price";
}
