import { Mail, Phone } from "lucide-react";

export function Business() {
  return (
    <section id="business" className="business-stage relative z-10">
      <div className="copy-plate business-plate">
        <p className="hero-index">06 — БАЙГУУЛЛАГА</p>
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
