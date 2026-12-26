"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { RainyLogo } from "@/components/logo";
import { MagneticButton } from "@/components/magnetic";
import { scrollToId } from "@/lib/lenis-store";

const LINKS = [
  { href: "/#rainydive", label: "RAINYDIVE" },
  { href: "/#rainy-lens", label: "RAINY LENS" },
  { href: "/#download", label: "Демо татах" },
  { href: "/#pricing", label: "Үнэ" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const pendingId = useRef<string | null>(null);

  useEffect(() => {
    if (open || !pendingId.current) return;
    const id = pendingId.current;
    pendingId.current = null;
    scrollToId(id);
  }, [open]);

  const goTo = (id: string, closeMenu = false) => {
    window.history.replaceState(null, "", `/#${id}`);
    if (closeMenu && open) {
      pendingId.current = id;
      setOpen(false);
      return;
    }
    scrollToId(id);
  };

  const goToDownload = () => {
    goTo("download", true);
  };

  return (
    <header className="site-nav">
      <a href="#content" className="skip-link">
        Үндсэн агуулга руу очих
      </a>
      <div className="site-wrap">
        <div className="nav-pill">
          <Link href="/" className="rounded-full px-2 py-1" aria-label="RAINY нүүр">
            <RainyLogo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Үндсэн цэс">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="nav-link"
                onClick={(event) => {
                  event.preventDefault();
                  const id = link.href.split("#")[1];
                  goTo(id);
                }}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <MagneticButton
                type="button"
                className="btn-ink"
                onClick={goToDownload}
              >
                <Download className="h-4 w-4" />
                <span>Демо татах</span>
              </MagneticButton>
            </div>
            <button
              type="button"
              className="nav-burger md:hidden"
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((value) => !value)}
            >
              <span className="sr-only">Цэс</span>
              <span className="flex flex-col gap-1.5">
                <span className="block h-0.5 w-4 bg-ink" />
                <span className="block h-0.5 w-4 bg-ink" />
              </span>
            </button>
          </div>
        </div>
        {open ? (
          <div id="mobile-nav" className="mobile-nav md:hidden">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={(event) => {
                  event.preventDefault();
                  const id = link.href.split("#")[1];
                  goTo(id, true);
                }}
              >
                {link.label}
              </Link>
            ))}
            <MagneticButton type="button" className="btn-ink mt-2" onClick={goToDownload}>
              <Download className="h-4 w-4" />
              <span>Демо татах</span>
            </MagneticButton>
          </div>
        ) : null}
      </div>
    </header>
  );
}
