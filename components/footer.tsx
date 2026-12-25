import Link from "next/link";
import { RainyLogo } from "@/components/logo";

export function Footer() {
  return (
    <footer className="site-footer relative z-10">
      <div className="footer-rule" />
      <div className="footer-grid">
        <div>
          <RainyLogo />
          <p>RAINY STUDIO · business@rainy.studio · 90220101 · agent.rainy.studio</p>
        </div>
        <div className="footer-links">
          <Link href="/#rainydive">RAINYDIVE</Link>
          <Link href="/#rainy-lens">RAINY LENS</Link>
          <Link href="/#download">Демо татах</Link>
          <Link href="/#pricing">Үнэ · Удахгүй</Link>
          <Link href="/license-notices">Лицензийн мэдэгдэл</Link>
        </div>
      </div>
    </footer>
  );
}
