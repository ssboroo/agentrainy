"use client";

import { useEffect, useState } from "react";
import { Check, Download, ShieldCheck } from "lucide-react";

const DEMOS = [
  {
    id: "rainydive",
    badge: "WINDOWS 10 / 11 · v2.1.0",
    name: "RAINYDIVE",
    tagline: "Монгол хэлээр ярьж Windows удирдах оффлайн агент",
    href: "/api/download?product=rainydive",
    button: "RAINYDIVE татах",
    highlights: [
      "3 хоног (72 цаг) бүх боломжийг үнэгүй туршина",
      "Сэрээх үг «Рэйни» болон кирилл / латин тушаал",
      "Интернэтгүй орчинд дотоод whisper.cpp хөдөлгүүрээр ажиллана",
    ],
  },
  {
    id: "rainy-lens",
    badge: "WINDOWS 10 / 11 · v1.0.0",
    name: "RAINY LENS",
    tagline: "Дурын программын цэсийг шууд монгол болгох давхарга",
    href: "/api/download?product=rainy-lens",
    button: "RAINY LENS татах",
    highlights: [
      "3 хоног (72 цаг) бүх горимыг үнэгүй туршина",
      "Auto · Hover · Region горим ба Ctrl+Alt+O эх текст харах",
      "Эх программын файлыг өөрчлөхгүй, бүрэн оффлайн",
    ],
  },
];

/** Live latest release tags from GitHub (via /api/download?meta=1); falls back to the bundled labels. */
function useLatestTags() {
  const [tags, setTags] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    Promise.all(
      ["rainydive", "rainy-lens"].map(async (product) => {
        try {
          const res = await fetch("/api/download?product=" + product + "&meta=1");
          if (!res.ok) return null;
          const data = (await res.json()) as { tag?: string | null; source?: string };
          return data.tag && data.source === "asset" ? ([product, data.tag] as const) : null;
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

export function DemoDownload() {
  const latestTags = useLatestTags();
  return (
    <section id="download" className="download-stage relative z-10">
      <div className="download-head copy-plate">
        <div>
          <p className="hero-index">05 — 3 ХОНОГ ҮНЭГҮЙ ДЕМО</p>
          <h2 className="display editorial-title">Татаж аваад туршаарай</h2>
        </div>
        <p className="download-note">
          Хоёр программыг хоёуланг нь 3 хоногийн турш үнэ төлбөргүй, карт болон бүртгэл шаардахгүйгээр
          компьютер дээрээ бүрэн туршиж үзэх боломжтой.
        </p>
      </div>

      <div className="download-grid">
        {DEMOS.map((item) => (
          <article key={item.id} className="download-card">
            <div className="download-card-top">
              <span className="download-pill">
                {latestTags[item.id]
                  ? "WINDOWS 10 / 11 · " + latestTags[item.id]
                  : item.badge}
              </span>
              <span className="download-free-tag">3 хоног үнэгүй</span>
            </div>
            <h3>{item.name}</h3>
            <p className="download-tagline">{item.tagline}</p>
            <ul className="download-list">
              {item.highlights.map((line) => (
                <li key={line}>
                  <Check className="h-4 w-4 shrink-0 text-[#1764FF]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="download-card-footer">
              <a href={item.href} download className="btn-ink download-btn">
                <Download className="h-4 w-4" />
                <span>{item.button}</span>
              </a>
              <span className="download-safe">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Windows 10 / 11 (64-bit) · Оффлайн суулгагч</span>
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
