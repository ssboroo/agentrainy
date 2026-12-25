"use client";

import { RainyDiveApp } from "@/components/rainydive/dive-app";

export function RainyDiveDemo() {
  return (
    <section id="rainydive" className="product-stage relative z-10">
      <div className="product-stage-copy copy-plate">
        <p className="hero-index">04 — ИНТЕРАКТИВ</p>
        <h2 className="display editorial-title">RAINYDIVE</h2>
        <p>
          Бодит 380×420 царцсан карт, 320×60 Рэйни капсул, 960×640 Тохиргоо ба Хэрэгслүүд.
          Ctrl+K командын талбар, Ctrl+Alt+Pause яаралтай зогсоолт.
        </p>
        <ul>
          <li>Сонсож байна · Бэлэн байна · Түр зогссон</li>
          <li>Зөвшөөрөл хүлээж байна · Яаралтай зогссон</li>
          <li>«Энэ файлыг устга» гэж бичээд эрсдэлийн картыг нээнэ үү</li>
        </ul>
      </div>
      <div className="product-stage-window">
        <RainyDiveApp />
      </div>
    </section>
  );
}
