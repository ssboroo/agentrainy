"use client";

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
  return (
    <section id="pricing" className="pricing-stage relative z-10">
      <div className="pricing-head copy-plate">
        <div>
          <p className="hero-index">06 — ҮНЭ · УДАХГҮЙ</p>
          <h2 className="display editorial-title">Үнэ · Удахгүй</h2>
        </div>
        <div className="pricing-coming-note">
          <p className="pricing-note">
            Төлбөрийн багцууд болон албан ёсны үнийн мэдээлэл удахгүй нээгдэнэ. Тэр болтол хоёр
            программыг хоёуланг нь 3 хоног үнэгүй татаж туршаарай.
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

      <div className="upcoming-grid">
        {UPCOMING_PLANS.map((plan, index) => (
          <article
            key={plan.name}
            className={`upcoming-card h-full ${plan.highlighted ? "is-featured" : ""}`}
          >
            <div className="upcoming-top">
              <span className="price-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="upcoming-pill">
                <Clock className="h-3.5 w-3.5" />
                <span>Удахгүй</span>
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
              <strong>Удахгүй</strong>
            </div>
          </article>
        ))}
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
