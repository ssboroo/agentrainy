import { Diagnostics } from "./diagnostics";
import { orders } from "@/lib/qpay";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RainyLogo } from "@/components/logo";
import { issuerConfig } from "@/lib/license-admin";
import { LicenseForm } from "./license-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Лицензийн удирдлага", robots: { index: false, follow: false } };

export default function AdminPage() {
  const panel = process.env.LICENSE_ADMIN_URL?.trim();
  if (panel && URL.canParse(panel)) {
    const url = new URL(panel);
    if (url.protocol === "https:" && !url.username && !url.password &&
        !(url.hostname === "agent.rainy.studio" && url.pathname.replace(/\/+$/, "") === "/admin")) {
      redirect(url.href);
    }
  }
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,#fff,#deeeff)] px-4 py-10 text-[#071337]">
      <div className="mx-auto max-w-xl">
        <header className="mb-8 flex items-center justify-between">
          <Link href="/"><RainyLogo /></Link>
          <Link href="/" className="text-sm font-medium">Нүүр хуудас →</Link>
        </header>
        <section className="rounded-3xl border border-white bg-white/90 p-6 shadow-xl shadow-blue-900/10 sm:p-9">
          <p className="text-xs font-bold tracking-widest text-blue-700">RAINY STUDIO · АДМИН</p>
          <h1 className="mt-3 mb-6 text-3xl font-extrabold">Лиценз үүсгэх</h1>
          <LicenseForm enabled={Boolean(issuerConfig())} />
          {issuerConfig()?.native && <Diagnostics />}
          <p className="mt-5 text-sm text-slate-600">QPay · {orders() ? "Тохиргоо бүртгэгдсэн" : "Онлайн төлбөр түр хаалттай"}</p>
        </section>
      </div>
    </main>
  );
}
