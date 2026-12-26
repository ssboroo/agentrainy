import QRCode from "qrcode";
import { isPeriodId } from "@/lib/pricing";
import { orderRequest, orders, paymentError } from "@/lib/qpay";

export async function GET() {
  return Response.json({ enabled: Boolean(orders()) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const email = typeof input?.email === "string" ? input.email.trim() : "";
  if (!email || email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !["dive", "lens"].includes(input.planId) || !isPeriodId(input.periodId)) {
    return Response.json({ error: "И-мэйл, багц, хугацаагаа шалгана уу." }, { status: 400 });
  }
  const id = crypto.randomUUID();
  const response = await orderRequest(id, "create", {
    id, email, period: input.periodId, plan: input.planId, claim: crypto.randomUUID(),
  });
  if (!response.ok) return paymentError();
  const invoice = await response.json();
  const qrImage = await QRCode.toDataURL(invoice.qrText, { margin: 3, width: 320 });
  const banks = invoice.banks.filter((bank: {link?: string}) =>
    typeof bank.link === "string" && /^[a-z][a-z0-9+.-]*:\/\//i.test(bank.link) &&
    !/^(javascript|data|file|vbscript|http|blob):/i.test(bank.link)
  ).map((bank: {name:string; description:string; link:string}) => ({
    name: bank.description || bank.name || "Банк", url: bank.link,
  }));
  return Response.json({ invoiceId: id, claim: invoice.claim, qrImage, banks },
    { headers: { "Cache-Control": "private, no-store" } });
}
