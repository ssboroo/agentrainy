import Link from "next/link";
import { RainyLogo } from "@/components/logo";

export function Footer() {
  return (
    <footer className="site-footer relative z-10">
      <div className="footer-rule" />
      <div className="footer-grid">
        <div>
          <RainyLogo />
          <p>
            RAINY STUDIO · business@rainy.studio · 90220101 · Telegram:{" "}
            <a href="https://t.me/boroobro" target="_blank" rel="noopener noreferrer">
              @boroobro
            </a>
          </p>
        </div>
        <div className="footer-links">
          <Link href="/#rainydive">RAINYDIVE</Link>
          <Link href="/#rainy-lens">RAINY LENS</Link>
          <Link href="/#download">Демо татах</Link>
          <Link href="/#pricing">Үнэ ба хугацаа</Link>
          <Link href="/license-notices">Лицензийн мэдэгдэл</Link>
        </div>
      </div>
    </footer>
  );
}
