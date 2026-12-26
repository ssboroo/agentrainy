import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type Orders = {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(url: string, init: RequestInit): Promise<Response> };
};
export function orders() {
  if (!process.env.QPAY_USERNAME?.trim() || !process.env.QPAY_PASSWORD?.trim() ||
      !process.env.QPAY_INVOICE_CODE?.trim() || !process.env.ADMIN_API_KEY?.trim()) return;
  return (getCloudflareContext().env as { ORDERS?: Orders }).ORDERS;
}

export function paymentError() {
  return Response.json({ error: "QPay холболт бэлэн биш байна. Түр хүлээгээд дахин шалгана уу." },
    { status: 503, headers: { "Cache-Control": "no-store" } });
}

export async function orderRequest(id: string, action: "create" | "notify" | "check", payload: object) {
  if (typeof id !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) {
    return Response.json({ error: "Захиалгын дугаар буруу." }, { status: 400 });
  }
  try {
    const ns = orders();
    if (!ns) return paymentError();
    return await ns.get(ns.idFromName(id)).fetch("https://order.internal/" + action, {
      method: "POST", body: JSON.stringify(payload),
    });
  } catch {
    return paymentError();
  }
}
