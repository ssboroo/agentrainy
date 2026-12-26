"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { getPeriod, getPlan, formatMnt } from "@/lib/pricing";
import { useCheckout } from "@/components/checkout-provider";

type Invoice = {
  invoiceId: string; claim: string; qrImage: string;
  banks: { name: string; url: string }[];
};
type Result = { paid: boolean; status: string; licenseKey?: string; expiresAt?: number; error?: string };

export function QPayModal() {
  const { open, planId, periodId } = useCheckout();
  return open ? <Checkout key={planId + periodId} /> : null;
}

function Checkout() {
  const { planId, periodId, closeCheckout } = useCheckout();
  const plan = getPlan(planId);
  const product = planId === "dive" ? "rainydive" : "rainy-lens";
  const storageKey = "rainy.order." + planId + "." + periodId;
  const [invoice, setInvoice] = useState<Invoice | null>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      return saved?.claim && saved?.invoiceId ? saved : null;
    } catch { return null; }
  });
  const [paid, setPaid] = useState<Result | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const checking = useRef(false);
  const [issuing, setIssuing] = useState(false);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    const email = new FormData(event.currentTarget).get("email");
    try {
      const res = await fetch("/api/qpay/invoice", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, periodId, email }),
      });
      const data = await res.json();
      if (!res.ok) { setMessage(data.error || "Нэхэмжлэх үүссэнгүй."); return; }
      setInvoice(data);
      try { sessionStorage.setItem(storageKey, JSON.stringify(data)); }
      catch { setMessage("Төлбөр баталгаажтал цонхоо нээлттэй үлдээнэ үү."); }
    } catch { setMessage("QPay-тай холбогдож чадсангүй."); }
    finally { setBusy(false); }
  }

  const check = useCallback(async () => {
    if (!invoice || checking.current || paid) return;
    checking.current = true;
    try {
      const res = await fetch("/api/qpay/check", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.invoiceId, claim: invoice.claim }),
      });
      const data: Result = await res.json();
      if (!res.ok) { setMessage(data.error || "Төлбөр шалгаж чадсангүй."); return; }
      setMessage("");
      if (data.status === "issuing") setIssuing(true);
      if (data.paid && data.licenseKey) setPaid(data);
    } catch { setMessage("Холболт тасарлаа. Дахин шалгаж байна."); }
    finally { checking.current = false; }
  }, [invoice, paid, setMessage, setPaid, setIssuing]);

  useEffect(() => {
    if (!invoice || paid) return;
    const refresh = () => { if (!document.hidden) void check(); };
    refresh();
    const timer = window.setInterval(refresh, issuing ? 15000 : 8000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [invoice, paid, check, issuing]);

  function forget() {
    try { sessionStorage.removeItem(storageKey); } catch {}
    setInvoice(null);
    setPaid(null);
    setIssuing(false);
    setMessage("");
  }

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog" aria-modal="true" aria-labelledby="qpay-title"
      onKeyDown={e => { if (e.key === "Escape" && !busy) closeCheckout(); }}>
      <div className="modal-panel">
        <div className="flex items-center justify-between">
          <h2 id="qpay-title" className="display text-2xl font-bold">
            {paid ? "Лиценз бэлэн боллоо" : "QPay төлбөр"}
          </h2>
          <button autoFocus className="modal-close" disabled={busy} onClick={closeCheckout}>Хаах</button>
        </div>
        <div className="modal-amount">
          <p>{plan.name} · {getPeriod(periodId).label}</p>
          <strong>{formatMnt(plan.prices[periodId])}</strong>
        </div>
        {paid ? (
          <div className="mt-4 space-y-4">
            <code className="license-key block select-all">{paid.licenseKey}</code>
            <p>{product === "rainydive" ? "RAINYDIVE → Лиценз оруулах" : "RAINY LENS → Лиценз / Идэвхжүүлэх"} цэсэнд түлхүүрээ оруулаад «Идэвхжүүлэх» дарна уу.</p>
            {paid.expiresAt && <p>Дуусах хугацаа · {new Date(paid.expiresAt * 1000).toLocaleString("mn-MN")}</p>}
            <button className="btn-ghost w-full" onClick={async () => {
              try { await navigator.clipboard.writeText(paid.licenseKey!); setMessage("Түлхүүрийг хууллаа."); }
              catch { setMessage("Түлхүүрийг сонгож хуулна уу."); }
            }}>Түлхүүр хуулах</button>
            <a href={"/api/download?product=" + product} className="btn-ink w-full">{plan.name} татах</a>
            <button className="text-sm underline" onClick={forget}>Түлхүүрээ хадгалсан, шинэ захиалга эхлүүлэх</button>
          </div>
        ) : invoice ? (
          <div className="mt-4 space-y-3 text-center">
            {issuing ? <p>Төлбөр баталгаажлаа. Лиценз бүртгэж байна. Дахин төлөх шаардлагагүй.</p> : <>
              <Image unoptimized src={invoice.qrImage} alt="QPay төлбөрийн QR код" width={240} height={240} className="mx-auto" />
              <div className="flex flex-wrap justify-center gap-2">
                {invoice.banks.map((bank, i) => <a key={i} href={bank.url} className="bank-pill">{bank.name}</a>)}
              </div>
              <p>Төлбөрийг автоматаар шалгаж байна. Түлхүүрээ автал энэ табыг бүү хаагаарай.</p>
            </>}
            <button className="btn-ink w-full" onClick={() => void check()}>Одоо шалгах</button>
            {!issuing && <button className="text-sm underline" onClick={() => {
              if (window.confirm("Төлбөр хийгээгүй бол үргэлжлүүлнэ үү. Энэ табаас нэхэмжлэхийг арилгана.")) forget();
            }}>Төлөөгүй нэхэмжлэхийг хаах</button>}
          </div>
        ) : (
          <form onSubmit={create} className="mt-5 space-y-4">
            <label className="modal-label">И-мэйл<input type="email" name="email" required maxLength={160} placeholder="name@company.mn" /></label>
            <p className="text-sm">Нэг компьютерт ашиглана. Эрхийн хугацаа төлбөр баталгаажихад эхэлнэ. Лицензийн түлхүүр энэ цонхонд гарна.</p>
            <button type="submit" className="btn-ink w-full" disabled={busy}>{busy ? "Үүсгэж байна…" : "QPay нэхэмжлэх үүсгэх"}</button>
          </form>
        )}
        {invoice && <p className="mt-3 break-all text-xs text-slate-600">Захиалга · {invoice.invoiceId}</p>}
        <p aria-live="polite" className="mt-3 text-sm font-semibold">{message}</p>
      </div>
    </div>
  );
}
