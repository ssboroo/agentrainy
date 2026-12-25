import { NextResponse } from "next/server";
import { confirmWebhook } from "@/lib/qpay";
import { findInvoiceBySenderNo, getInvoice } from "@/lib/qpay-store";

export async function POST(request: Request) {
  const url = new URL(request.url);
  let invoiceId = url.searchParams.get("invoice_id") ?? "";

  try {
    const body = (await request.json()) as {
      invoice_id?: string;
      object_id?: string;
      sender_invoice_no?: string;
      payment_id?: string;
    };
    invoiceId =
      invoiceId || body.invoice_id || body.object_id || invoiceId;
    if (!invoiceId && body.sender_invoice_no) {
      invoiceId = findInvoiceBySenderNo(body.sender_invoice_no)?.invoiceId ?? "";
    }
  } catch {
    // QPay may send query-only callbacks.
  }

  if (!invoiceId || !getInvoice(invoiceId)) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const paid = await confirmWebhook(invoiceId);
  return NextResponse.json({
    ok: true,
    invoiceId,
    status: paid?.status ?? "pending",
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const invoiceId = url.searchParams.get("invoice_id") ?? "";
  if (!invoiceId || !getInvoice(invoiceId)) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }
  const paid = await confirmWebhook(invoiceId);
  return NextResponse.json({
    ok: true,
    invoiceId,
    status: paid?.status ?? "pending",
  });
}
