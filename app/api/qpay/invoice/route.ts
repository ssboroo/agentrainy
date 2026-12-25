import { NextResponse } from "next/server";
import { isPeriodId, isPlanId } from "@/lib/pricing";
import { createInvoice } from "@/lib/qpay";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      planId?: string;
      periodId?: string;
      email?: string;
      companyName?: string;
      registerNumber?: string;
    };

    const email = body.email?.trim() ?? "";
    if (!body.planId || !isPlanId(body.planId)) {
      return NextResponse.json({ error: "Багц буруу байна." }, { status: 400 });
    }
    if (!body.periodId || !isPeriodId(body.periodId)) {
      return NextResponse.json({ error: "Хугацаа буруу байна." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "И-мэйл хаягаа зөв оруулна уу." },
        { status: 400 },
      );
    }

    const invoice = await createInvoice({
      planId: body.planId,
      periodId: body.periodId,
      email,
      companyName: body.companyName?.trim() || undefined,
      registerNumber: body.registerNumber?.trim() || undefined,
    });

    return NextResponse.json(invoice);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Нэхэмжлэх үүсгэж чадсангүй.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
