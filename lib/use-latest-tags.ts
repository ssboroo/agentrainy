"use client";

import { useEffect, useState } from "react";

const PRODUCTS = ["rainydive", "rainy-lens"] as const;

/** Live latest release tags from GitHub via /api/download?meta=1. */
export function useLatestTags() {
  const [tags, setTags] = useState<Record<string, string>>({});

  useEffect(() => {
    let alive = true;
    Promise.all(
      PRODUCTS.map(async (product) => {
        try {
          const res = await fetch("/api/download?product=" + product + "&meta=1", {
            cache: "no-store",
          });
          if (!res.ok) return null;
          const data = (await res.json()) as { tag?: string | null; source?: string };
          return data.tag ? ([product, data.tag] as const) : null;
        } catch {
          return null;
        }
      }),
    ).then((entries) => {
      if (!alive) return;
      const next: Record<string, string> = {};
      for (const entry of entries) if (entry) next[entry[0]] = entry[1];
      setTags(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  return tags;
}
