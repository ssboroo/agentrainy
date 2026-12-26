"use client";

import { Download } from "lucide-react";
import { RainyDiveApp, type DiveDemo } from "@/components/rainydive/dive-app";

export function RainyDiveDemo({ demo }: { demo: DiveDemo }) {
  return (
    <section id="rainydive" className="product-stage relative z-10">
      <div className="product-stage-copy copy-plate h-full">
        <p className="hero-index">03 — БОДИТ ИНТЕРФЭЙС · RAINYDIVE</p>
        <h2 className="display editorial-title">RAINYDIVE</h2>
        <p>
          Компьютер дээрээ суух яг бодит цонхнуудаар нь энд шууд туршаад үзээрэй: үндсэн карт,
          ажлын явцад саад болохгүй жижиг «Рэйни капсул», мөн бүрэн тохиргооны самбар.
        </p>
        <ul>
          <li>Микрофон дээр дарж дууны долгионыг асаана</li>
          <li>«Энэ файлыг устга» гэж бичээд эрсдэлийн зөвшөөрлийн картыг шалгана</li>
          <li>Доод товчоор Рэйни капсул болон 960×640 Тохиргооны цонх руу сэлгэнэ</li>
        </ul>
        <div className="stage-download-row">
          <a href="/api/download?product=rainydive" download className="btn-ink">
            <Download className="h-4 w-4" />
            <span>RAINYDIVE татах · 3 хоног үнэгүй</span>
          </a>
          <span className="stage-download-note">Windows 10 / 11 (64-bit) · Карт шаардахгүй</span>
        </div>
      </div>
      <div className="product-stage-window">
        <div className="dive-showcase">
          <RainyDiveApp demo={demo} />
        </div>
      </div>
    </section>
  );
}
