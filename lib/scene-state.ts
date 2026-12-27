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
  mobile: false,
  morphStudio: 1,
  morphDive: 0,
  morphLens: 0,
  morphRain: 0,
};

export function focusFromScroll(progress: number): SceneFocus {
  if (progress < 0.18) return "hero";
  if (progress < 0.4) return "dive";
  if (progress < 0.62) return "lens";
  if (progress < 0.82) return "download";
  return "price";
}

const sectionCache: Record<string, number> = {};
let cacheStamp = 0;

export function invalidateSceneLayout() {
  cacheStamp = 0;
}

function sectionTop(id: string) {
  const now = performance.now();
  if (now - cacheStamp > 250) {
    cacheStamp = now;
    sectionCache.rainydive = document.getElementById("rainydive")?.offsetTop ?? Number.POSITIVE_INFINITY;
    sectionCache["rainy-lens"] = document.getElementById("rainy-lens")?.offsetTop ?? Number.POSITIVE_INFINITY;
    sectionCache.download = document.getElementById("download")?.offsetTop ?? Number.POSITIVE_INFINITY;
    sectionCache.business = document.getElementById("business")?.offsetTop ?? Number.POSITIVE_INFINITY;
    sectionCache.maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }
  return sectionCache[id] ?? Number.POSITIVE_INFINITY;
}

export function cachedMaxScroll() {
  sectionTop("rainydive");
  return sectionCache.maxScroll || 1;
}

function blend(value: number, start: number, end: number) {
  if (end <= start) return value >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (value - start) / (end - start)));
}

export function syncSceneFromDom() {
  const view = window.scrollY + window.innerHeight * 0.38;
  const diveTop = sectionTop("rainydive");
  const lensTop = sectionTop("rainy-lens");
  const downloadTop = sectionTop("download");
  const businessTop = sectionTop("business");
  const fade = window.innerHeight * 0.28;

  if (view < diveTop) sceneState.focus = "hero";
  else if (view < lensTop) sceneState.focus = "dive";
  else if (view < downloadTop) sceneState.focus = "lens";
  else if (view < businessTop) sceneState.focus = "download";
  else sceneState.focus = "price";

  const toDive = blend(view, diveTop - fade, diveTop + fade * 0.35);
  const toLens = blend(view, lensTop - fade, lensTop + fade * 0.35);
  const toRain = blend(view, downloadTop - fade, downloadTop + fade * 0.2);

  sceneState.morphRain = toRain;
  sceneState.morphLens = toLens * (1 - toRain);
  sceneState.morphDive = toDive * (1 - toLens) * (1 - toRain);
  sceneState.morphStudio = (1 - toDive) * (1 - toRain);
}
