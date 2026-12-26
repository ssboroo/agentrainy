"use client";

import { useRef, useState, type FormEvent } from "react";
import { PERIODS } from "@/lib/pricing";

const field = "mt-2 block w-full rounded-xl border border-slate-200 bg-white p-3 text-base font-normal focus:outline-blue-600";

export function LicenseForm({ enabled }: { enabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [key, setKey] = useState("");
  const [expires, setExpires] = useState("");
  const requestId = useRef("");

  async function issue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabled || busy || key) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    (form.elements.namedItem("admin") as HTMLInputElement).value = "";
    setBusy(true);
    setError("");
    try {
      requestId.current ||= crypto.randomUUID();
      const res = await fetch("/api/admin/licenses", {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: data.get("admin"), customer_name: data.get("customer"), product: data.get("product"),
          plan: data.get("plan"), request_id: requestId.current,
        }),
      });
      const result = await res.json();
      if (res.ok && result.license_key) {
        setExpires(result.expires_at ? new Date(result.expires_at * 1000).toLocaleString("mn-MN") : "");
        setKey(result.license_key);
      }
      else setError(result.error || "Хүсэлт амжилтгүй боллоо.");
    } catch {
      setError("Холболт тасарлаа. Дахин оролдохоос өмнө лиценз үүссэн эсэхийг шалгана уу.");
    } finally {
      setBusy(false);
    }
  }

  if (key) return (
    <div role="status" className="space-y-5">
      <p>Лиценз үүслээ. Түлхүүрээ хуулж хадгална уу.</p>
      {expires && <p>Дуусах хугацаа · {expires}</p>}
      <code className="block select-all rounded-xl bg-blue-50 p-4 text-center font-bold">{key}</code>
      <button type="button" className="font-bold text-blue-700" onClick={() => {
        requestId.current = "";
        setKey("");
      }}>Түлхүүрийг нууж, шинэ хүсэлт эхлүүлэх</button>
    </div>
  );

  return (
    <form onSubmit={issue} autoComplete="off">
      {!enabled && <p role="status" className="mb-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
        Лицензийн серверийн холболт тохируулаагүй тул түлхүүр үүсгэх боломжгүй байна.
      </p>}
      <fieldset onChange={(e) => { if (e.target.getAttribute("name") !== "admin") requestId.current = ""; }} disabled={!enabled || busy} className="grid gap-5 text-sm font-semibold disabled:opacity-60">
        <label>Хэрэглэгчийн нэр<input className={field} name="customer" required maxLength={100} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>Программ<select className={field} name="product">
            <option value="rainy-lens">RAINY LENS</option><option value="rainydive">RAINYDIVE</option>
          </select></label>
          <label>Хугацаа<select className={field} name="plan">
            {PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select></label>
        </div>
        <label>Админ нууц үг<input className={field} type="password" name="admin" autoComplete="current-password" required /></label>
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <button type="submit" className="rounded-xl bg-[#071337] p-4 text-white disabled:cursor-not-allowed">
          {busy ? "Хүсэлт илгээж байна…" : "Лиценз үүсгэх"}
        </button>
      </fieldset>
    </form>
  );
}
