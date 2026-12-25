"use client";

import { RainyLensApp } from "@/components/rainylens/lens-app";

export function RainyLensDemo() {
  return (
    <section id="rainy-lens" className="product-stage product-stage-lens relative z-10">
      <div className="product-stage-copy copy-plate">
        <p className="hero-index">05 — ИНТЕРАКТИВ</p>
        <h2 className="display editorial-title">RAINY LENS</h2>
        <p>
          Бодит 436×452 гэрэлт цэнхэр шилэн самбар, 392×66 Rainy Mini капсул.
          Auto, Hover, Region горим. Ctrl+Alt+O дарж эх англи текстийг харна.
        </p>
        <ul>
          <li>Идэвхтэй · Унтраалттай</li>
          <li>Файл · Нүүр · Хадгалах · Нэр өгч хадгалах · Хэвлэх</li>
          <li>OCR · AI төлөв самбар дээр харагдана</li>
        </ul>
      </div>
      <div className="product-stage-window">
        <RainyLensApp />
      </div>
    </section>
  );
}
