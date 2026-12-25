"use client";

import Link from "next/link";
import { FitBox } from "@/components/fit-box";
import { MagneticButton } from "@/components/magnetic";
import { RainyDiveApp } from "@/components/rainydive/dive-app";
import { RainyLensMini, RainyLensPanel } from "@/components/rainylens/panel";
import { useCheckout } from "@/components/checkout-provider";
import { scrollToId } from "@/lib/lenis-store";

export function Hero() {
  const { openCheckout } = useCheckout();

  return (
    <section className="hero-stage relative z-10">
      <div className="hero-grid">
        <div className="hero-copy copy-plate">
          <p className="hero-index">01 — RAINY STUDIO · WINDOWS</p>
          <h1 className="display hero-title">
            <span>Цааш хар.</span>
            <span>Цааш бүтээ.</span>
          </h1>
          <p className="hero-lead">
            RAINYDIVE болон RAINY LENS. Windows дээрх офлайн дуут агент ба UI орчуулгын давхарга.
          </p>
          <div className="hero-actions">
            <MagneticButton type="button" className="btn-ink" onClick={() => openCheckout("bundle")}>
              Худалдаж авах
            </MagneticButton>
            <Link
              href="/#rainydive"
              className="btn-ghost"
              onClick={(event) => {
                event.preventDefault();
                window.history.replaceState(null, "", "/#rainydive");
                scrollToId("rainydive");
              }}
            >
              Интерактив демо
            </Link>
          </div>
          <dl className="hero-meta">
            <div>
              <dt>RAINYDIVE</dt>
              <dd>380×420 карт · Рэйни капсул</dd>
            </div>
            <div>
              <dt>RAINY LENS</dt>
              <dd>436×452 самбар · Rainy Mini</dd>
            </div>
          </dl>
        </div>

        <div className="hero-windows">
          <div className="hero-window hero-window-dive">
            <div className="hero-scale hero-scale-dive">
              <FitBox width={380} height={430}>
                <RainyDiveApp />
              </FitBox>
            </div>
          </div>
          <div className="hero-window hero-window-lens">
            <div className="hero-scale hero-scale-lens">
              <FitBox width={436} height={452} className="lens-fit">
                <RainyLensPanel
                  power
                  mode={0}
                  lang={0}
                  ocr
                  ai
                  onTogglePower={() => undefined}
                  onMode={() => undefined}
                  onCycleLang={() => undefined}
                />
              </FitBox>
              <div className="hero-mini">
                <FitBox width={392} height={66} className="lens-mini-fit">
                  <RainyLensMini power lang={0} onOpen={() => undefined} />
                </FitBox>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
