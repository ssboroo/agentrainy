"use client";

import { useState, type FormEvent } from "react";

export function Diagnostics() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function check(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const password = new FormData(e.currentTarget).get("password");
    e.currentTarget.reset();
    setBusy(true);
    setMessage("Шалгаж байна…");
    try {
      const response = await fetch("/api/admin/licenses", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ password, action: "diagnose" }),
      });
      const result = await response.json();
      setMessage(result.error || result.checks.map((c: {product:string; success:boolean; stage:string}) =>
        c.product.toUpperCase() + " · " + (c.success ? "" : "Алдаа · ") + c.stage).join("\n"));
    } catch {
      setMessage("Шалгалтын хариу ирсэнгүй. Бүртгэлийг шалгана уу.");
    } finally { setBusy(false); }
  }
  return <details className="mt-7 border-t border-slate-200 pt-5">
    <summary className="cursor-pointer font-bold">Лицензийн холболт шалгах</summary>
    <p className="my-3 text-sm">Хоёр программд тус бүр нэг түр лиценз үүсгэж, идэвхжүүлэлт болон гарын үсгийг шалгаад туршилтын бүртгэлийг арилгана. Төлбөр авахгүй.</p>
    <form onSubmit={check} className="space-y-3">
      <label>Шалгалтын админ нууц үг<input name="password" type="password" autoComplete="current-password" required className="mt-2 block w-full rounded-xl border border-slate-300 p-3" /></label>
      <button type="submit" disabled={busy} className="btn-ghost w-full">Хоёр программыг шалгах</button>
      <p role="status" className="whitespace-pre-line text-sm">{message}</p>
    </form>
  </details>;
}
