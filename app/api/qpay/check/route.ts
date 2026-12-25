import { NextResponse } from "next/server";
import { checkInvoice } from "@/lib/qpay";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      invoiceId?: string;
      demoConfirm?: boolean;
    };
    if (!body.invoiceId) {
      return NextResponse.json(
        { error: "Нэхэмжлэхийн дугаар дутуу байна." },
        { status: 400 },
      );
    }
    const result = await checkInvoice(body.invoiceId, Boolean(body.demoConfirm));
    if (!result.ok) {
      return NextResponse.json(result, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Төлбөр шалгаж чадсангүй.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
