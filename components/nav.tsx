"use client";

import { useState } from "react";
import Link from "next/link";
import { RainyLogo } from "@/components/logo";
import { MagneticButton } from "@/components/magnetic";
import { useCheckout } from "@/components/checkout-provider";
import { scrollToId } from "@/lib/lenis-store";

const LINKS = [
  { href: "/#rainydive", label: "RAINYDIVE" },
  { href: "/#rainy-lens", label: "RAINY LENS" },
  { href: "/#pricing", label: "Үнэ" },
  { href: "/#business", label: "Байгууллага" },
];

export function Nav() {
  const { openCheckout } = useCheckout();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-nav">
      <a href="#content" className="skip-link">
        Агуулга руу очих
      </a>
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
                window.history.replaceState(null, "", link.href);
                scrollToId(id);
              }}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <MagneticButton
            type="button"
            className="btn-ink hidden px-4 py-2.5 text-[13px] sm:inline-flex"
            onClick={() => openCheckout("bundle")}
          >
            Худалдаж авах
          </MagneticButton>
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
                setOpen(false);
                const id = link.href.split("#")[1];
                window.history.replaceState(null, "", link.href);
                scrollToId(id);
              }}
            >
              {link.label}
            </Link>
          ))}
          <MagneticButton
            type="button"
            className="btn-ink mt-2"
            onClick={() => {
              setOpen(false);
              openCheckout("bundle");
            }}
          >
            Худалдаж авах
          </MagneticButton>
        </div>
      ) : null}
    </header>
  );
}
