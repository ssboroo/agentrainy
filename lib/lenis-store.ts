import type Lenis from "lenis";

export const lenisStore: { current: Lenis | null } = { current: null };

export function scrollToId(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  if (lenisStore.current) {
    lenisStore.current.scrollTo(target, { offset: -112, duration: 1.15 });
    return;
  }
  target.scrollIntoView({ behavior: "smooth", block: "start" });
}
