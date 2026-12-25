"use client";

import { PERIODS, PLANS, formatMnt } from "@/lib/pricing";
import { MagneticButton } from "@/components/magnetic";
import { useCheckout } from "@/components/checkout-provider";

export function Pricing() {
  const { periodId, setPeriodId, openCheckout } = useCheckout();
  const featured = PLANS.filter((plan) => plan.id === "lens" || plan.id === "dive" || plan.id === "bundle");
  const org = PLANS.filter((plan) => plan.id === "business" || plan.id === "corporate");

  return (
    <section id="pricing" className="pricing-stage relative z-10">
      <div className="pricing-head copy-plate">
        <div>
          <p className="hero-index">06 — ҮНЭ · MNT</p>
          <h2 className="display editorial-title">Багцаа сонго</h2>
        </div>
        <p className="pricing-note">
          QPay-ээр төлнө. RAINY LENS шууд татагдана. RAINYDIVE урьдчилсан захиалга.
        </p>
      </div>

      <div className="period-switch" role="tablist" aria-label="Хугацаа">
        {PERIODS.map((period) => (
          <button
            key={period.id}
            type="button"
            role="tab"
            aria-selected={periodId === period.id}
            onClick={() => setPeriodId(period.id)}
            className={periodId === period.id ? "is-active" : ""}
          >
            {period.label}
            {period.hint ? <span>{period.hint}</span> : null}
          </button>
        ))}
      </div>

      <div className="pricing-stack">
        {featured.map((plan, index) => (
          <article
            key={plan.id}
            className={`price-slab ${plan.highlighted ? "is-featured" : ""}`}
          >
            <p className="price-index">{String(index + 1).padStart(2, "0")}</p>
            <div className="price-copy">
              <p className="price-badge">{plan.badge}</p>
              <h3>{plan.name}</h3>
              <p className="price-summary">{plan.summary}</p>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </div>
            <p className="price-amount">{formatMnt(plan.prices[periodId])}</p>
            <MagneticButton
              type="button"
              className={plan.highlighted ? "btn-light" : "btn-ink"}
              onClick={() => openCheckout(plan.id)}
            >
              Худалдаж авах
            </MagneticButton>
          </article>
        ))}
      </div>

      <div className="org-row">
        {org.map((plan) => (
          <article key={plan.id} className="org-slab">
            <div>
              <p className="price-badge">{plan.badge}</p>
              <h3>{plan.name}</h3>
              <p>{plan.summary}</p>
            </div>
            <p className="price-amount">{formatMnt(plan.prices[periodId])}</p>
            <MagneticButton type="button" className="btn-ink" onClick={() => openCheckout(plan.id)}>
              Худалдаж авах
            </MagneticButton>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Business() {
  const { openCheckout } = useCheckout();
  return (
    <section id="business" className="business-stage relative z-10">
      <div className="copy-plate">
      <p className="hero-index">07 — БАЙГУУЛЛАГА</p>
      <h2 className="display editorial-title">Баг, гэрээ, E-barimt</h2>
      <p>
        Business 5 компьютер, Corporate 15+ компьютер. Хоёр программ, толь тохируулга, SLA,
        албан ёсны баримт.
      </p>
      <div className="hero-actions">
        <MagneticButton type="button" className="btn-ink" onClick={() => openCheckout("business")}>
          Business авах
        </MagneticButton>
        <MagneticButton type="button" className="btn-ghost" onClick={() => openCheckout("corporate")}>
          Corporate холбогдох
        </MagneticButton>
      </div>
      </div>
    </section>
  );
}
