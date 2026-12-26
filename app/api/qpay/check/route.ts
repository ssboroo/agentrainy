import { orderRequest } from "@/lib/qpay";

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  if (typeof input?.claim !== "string" || input.claim.length !== 36) {
    return Response.json({ error: "Захиалгын эрх дутуу байна." }, { status: 403 });
  }
  return orderRequest(input.invoiceId, "check", { claim: input.claim });
}
