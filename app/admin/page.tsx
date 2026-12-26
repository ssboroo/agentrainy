import { Panel } from "./panel";
import { orders } from "@/lib/qpay";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RainyLogo } from "@/components/logo";
import { issuerConfig, sessionExpiry } from "@/lib/license-admin";


export const dynamic = "force-dynamic";
export const metadata = { title: "Лицензийн удирдлага", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const panel = process.env.LICENSE_ADMIN_URL?.trim();
  if (panel && URL.canParse(panel)) {
    const url = new URL(panel);
    if (url.protocol === "https:" && !url.username && !url.password &&
        !(url.hostname === "agent.rainy.studio" && url.pathname.replace(/\/+$/, "") === "/admin")) {
      redirect(url.href);
    }
  }
  const config = issuerConfig();
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,#fff,#deeeff)] px-4 py-10 text-[#071337]">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between">
          <Link href="/"><RainyLogo /></Link>
          <Link href="/" className="text-sm font-medium">Нүүр хуудас →</Link>
        </header>
        <Panel initial={config ? await sessionExpiry(config.password) : 0}
          enabled={Boolean(config)} native={Boolean(config?.native)} qpay={Boolean(orders())} />
      </div>
    </main>
  );
}
