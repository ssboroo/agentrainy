"use client";

import { useEffect, useState } from "react";
import { useCheckout } from "./checkout-provider";
import { PERIODS, formatMnt, getPlan } from "@/lib/pricing";
import Link from "next/link";
import { Clock, Download, Mail, Phone } from "lucide-react";
import { scrollToId } from "@/lib/lenis-store";

const UPCOMING_PLANS = [
  {
    name: "RAINY LENS",
    badge: "ХУВИЙН ХЭРЭГЛЭЭ",
    summary: "Дурын Windows программын цэс, товчийг монгол хэл рүү шууд орчуулах давхарга.",
    features: ["Auto · Hover · Region горим", "Rainy Mini хөвөгч капсул", "Бүрэн оффлайн орчуулга"],
  },
  {
    name: "RAINYDIVE",
    badge: "ХУВИЙН ХЭРЭГЛЭЭ",
    summary: "Монгол хэлээр ярьж, бичиж компьютерээ удирдах оффлайн дуут агент.",
    features: ["«Рэйни» дуут удирдлага", "Зөвхөн таны хоолой таних профайл", "Эрсдэлийн зөвшөөрлийн хамгаалалт"],
  },
  {
    name: "RAINY Bundle",
    badge: "ХОЁУЛАА ХАМТ",
    summary: "RAINYDIVE болон RAINY LENS хоёр программыг нэг багцаар ашиглах шийдэл.",
    features: ["Хоёр программ бүрэн эрхтэй", "Нэг лицензийн удирдлага", "Шинэчлэлтүүд багтсан"],
    highlighted: true,
  },
  {
    name: "Business",
    badge: "БАЙГУУЛЛАГА · 5 КОМПЬЮТЕР",
    summary: "Жижиг болон дунд багт зориулсан 5 компьютерийн лиценз, E-barimt баримт.",
    features: ["5 компьютерт суух эрх", "Албан ёсны нэхэмжлэх, E-barimt", "Багийн дэмжлэг"],
  },
  {
    name: "Corporate",
    badge: "ТОМ БАЙГУУЛЛАГА · 15+ КОМПЬЮТЕР",
    summary: "Байгууллагын тусгай нэр томьёоны толь, гэрээт дэмжлэгтэй шийдэл.",
    features: ["15+ компьютерийн нэгдсэн эрх", "Тусгай нэр томьёоны толь тохируулга", "Гэрээт SLA үйлчилгээ"],
  },
];

export function Pricing() {
  const { periodId, setPeriodId, openCheckout } = useCheckout();
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    fetch("/api/qpay/invoice", { cache: "no-store" })
      .then(res => res.json()).then(data => setEnabled(data.enabled === true)).catch(() => {});
  }, []);
  return (
    <section id="pricing" className="pricing-stage relative z-10">
      <div className="pricing-head copy-plate">
        <div>
          <p className="hero-index">06 — ЛИЦЕНЗ</p>
          <h2 className="display editorial-title">Үнэ ба хугацаа</h2>
        </div>
        <div className="pricing-coming-note">
          <p className="pricing-note">
            {enabled ? "QPay төлбөр баталгаажмагц лицензийн түлхүүр энэ цонхонд гарна." :
              "Онлайн төлбөр түр хаалттай. Хоёр программыг 3 хоног үнэгүй туршаарай."}
          </p>
          <Link
            href="/#download"
            className="btn-ghost pricing-demo-link"
            onClick={(event) => {
              event.preventDefault();
              window.history.replaceState(null, "", "/#download");
              scrollToId("download");
            }}
          >
            <Download className="h-4 w-4" />
            <span>3 хоног үнэгүй демо татах</span>
          </Link>
        </div>
      </div>

      <div className="my-6 flex justify-center gap-2">
        {PERIODS.map(p => <button type="button" key={p.id} aria-pressed={periodId === p.id}
          className={periodId === p.id ? "btn-ink" : "btn-ghost"}
          onClick={() => setPeriodId(p.id)}>{p.label}</button>)}
      </div>
      <div className="upcoming-grid">
        {UPCOMING_PLANS.map((plan, index) => {
          const id = index === 0 ? "lens" : index === 1 ? "dive" : null;
          return (
          <article
            key={plan.name}
            className={`upcoming-card h-full ${plan.highlighted ? "is-featured" : ""}`}
          >
            <div className="upcoming-top">
              <span className="price-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="upcoming-pill">
                <Clock className="h-3.5 w-3.5" />
                <span>{id ? getPlan(id).badge : "Удахгүй"}</span>
              </span>
            </div>
            <p className="price-badge">{plan.badge}</p>
            <h3>{plan.name}</h3>
            <p className="price-summary">{plan.summary}</p>
            <ul>
              {plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <div className="upcoming-status">
              <span>Үнийн мэдээлэл</span>
              <strong>{id ? formatMnt(getPlan(id).prices[periodId]) : "Удахгүй"}</strong>
            </div>
            {id && enabled && <button className="btn-ink mt-4 w-full" onClick={() => openCheckout(id)}>
              QPay-аар төлөх
            </button>}
          </article>
        );})}
      </div>
    </section>
  );
}

export function Business() {
  return (
    <section id="business" className="business-stage relative z-10">
      <div className="copy-plate business-plate">
        <p className="hero-index">07 — БАЙГУУЛЛАГА</p>
        <h2 className="display editorial-title">Байгууллагын хамтын ажиллагаа</h2>
        <p>
          Баг болон байгууллагадаа олноор нь турших, тусгай нэр томьёоны толь тохируулах эсвэл
          албан ёсны гэрээ байгуулах бол бидэнтэй шууд холбогдоорой.
        </p>
        <div className="hero-actions">
          <a href="mailto:business@rainy.studio" className="btn-ink">
            <Mail className="h-4 w-4" />
            <span>business@rainy.studio</span>
          </a>
          <a href="tel:+97690220101" className="btn-ghost">
            <Phone className="h-4 w-4" />
            <span>90220101</span>
          </a>
        </div>
      </div>
    </section>
  );
}
