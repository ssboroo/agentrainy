"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { getPeriod, getPlan, formatMnt } from "@/lib/pricing";
import { useLatestTags } from "@/lib/use-latest-tags";
import { useCheckout } from "@/components/checkout-provider";

type InvoicePayload = {
  invoiceId: string;
  amount: number;
  amountLabel: string;
  demo: boolean;
  qrSvg: string;
  planName: string;
  periodLabel: string;
  banks: { name: string; url?: string }[];
};

type PaidPayload = {
  paid: boolean;
  licenseKey?: string;
  planName?: string;
  downloadLens?: boolean;
  preorderDive?: boolean;
  fulfillment?: string;
};

export function QPayModal() {
  const { open, planId, periodId } = useCheckout();
  if (!open) return null;
  return <QPayModalInner key={`${planId}-${periodId}`} />;
}

function QPayModalInner() {
  const { planId, periodId, closeCheckout } = useCheckout();
  const plan = getPlan(planId);
  const period = getPeriod(periodId);
  const amount = plan.prices[periodId];

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [registerNumber, setRegisterNumber] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [invoice, setInvoice] = useState<InvoicePayload | null>(null);
  const [paid, setPaid] = useState<PaidPayload | null>(null);
  const latestTags = useLatestTags();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCheckout();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeCheckout]);

  const title = useMemo(() => {
    if (paid?.paid) return "Захиалга баталгаажлаа";
    if (invoice) return "QPay төлбөр";
    return "QPay төлбөр үүсгэх";
  }, [invoice, paid]);

  async function createInvoice(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/qpay/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          periodId,
          email,
          companyName,
          registerNumber,
        }),
      });
      const data = (await response.json()) as InvoicePayload & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Нэхэмжлэх үүсгэж чадсангүй.");
      }
      setInvoice(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  }

  async function checkPayment() {
    if (!invoice) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/qpay/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: invoice.invoiceId,
          demoConfirm: invoice.demo,
        }),
      });
      const data = (await response.json()) as PaidPayload & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Төлбөр шалгаж чадсангүй.");
      }
      if (!data.paid) {
        setError("Төлбөр хараахан баталгаажаагүй байна.");
        return;
      }
      setPaid(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qpay-title"
      onClick={closeCheckout}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        className="modal-panel"
        onClick={(event) => event.stopPropagation()}
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="hero-index">QPAY · MNT</p>
            <h2 id="qpay-title" className="display mt-2 text-4xl">
              {title}
            </h2>
          </div>
          <button type="button" className="modal-close" onClick={closeCheckout}>
            Хаах
          </button>
        </div>

        <div className="modal-amount">
          <p>
            {plan.name} · {period.label}
          </p>
          <p>{formatMnt(amount)}</p>
        </div>

        {paid?.paid ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-ink-soft">Лицензийн түлхүүр {email} хаягт бүртгэгдлээ.</p>
            <div className="license-key">{paid.licenseKey}</div>
            {paid.downloadLens ? (
              <a href="/api/download?product=rainy-lens" className="btn-primary w-full">
                RAINY LENS{latestTags["rainy-lens"] ? " " + latestTags["rainy-lens"] : ""} татах (.exe)
              </a>
            ) : null}
            {paid.preorderDive ? (
              <div className="modal-note">
                RAINYDIVE{latestTags.rainydive ? " " + latestTags.rainydive : ""} урьдчилсан захиалга
                баталгаажлаа. Хувилбар гарахад татах холбоосыг и-мэйлээр илгээнэ.
              </div>
            ) : null}
            {paid.fulfillment === "contract" ? (
              <div className="modal-note">
                Байгууллагын лиценз үүслээ. E-barimt болон гэрээг business@rainy.studio хаягаар
                үргэлжлүүлнэ.
              </div>
            ) : null}
          </div>
        ) : invoice ? (
          <div className="mt-5">
            <div
              className="qr-frame"
              dangerouslySetInnerHTML={{ __html: invoice.qrSvg }}
            />
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {invoice.banks.map((bank) =>
                bank.url ? (
                  <a key={bank.name} href={bank.url} className="bank-pill">
                    {bank.name}
                  </a>
                ) : (
                  <span key={bank.name} className="bank-pill">
                    {bank.name}
                  </span>
                ),
              )}
            </div>
            <button
              type="button"
              className="btn-primary mt-5 w-full"
              onClick={() => void checkPayment()}
              disabled={loading}
            >
              {invoice.demo ? "Төлбөр шалгах (Демо)" : "Төлбөр шалгах"}
            </button>
          </div>
        ) : (
          <form onSubmit={(event) => void createInvoice(event)} className="mt-5 space-y-3">
            <label className="modal-label">
              И-мэйл
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@company.mn"
              />
            </label>
            {plan.ebarimt ? (
              <>
                <label className="modal-label">
                  Байгууллагын нэр
                  <input
                    value={companyName}
                    onChange={(event) => setCompanyName(event.target.value)}
                  />
                </label>
                <label className="modal-label">
                  Регистрийн дугаар
                  <input
                    value={registerNumber}
                    onChange={(event) => setRegisterNumber(event.target.value)}
                  />
                </label>
              </>
            ) : null}
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? "Үүсгэж байна…" : "QPay нэхэмжлэх үүсгэх"}
            </button>
          </form>
        )}

        {error ? <p className="mt-3 text-sm font-semibold text-red-600">{error}</p> : null}
      </motion.div>
    </motion.div>
  );
}
