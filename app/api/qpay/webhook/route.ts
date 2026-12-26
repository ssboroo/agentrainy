import { orderRequest } from "@/lib/qpay";

// A callback is only a signal. The order checks the stored QPay invoice directly.
export async function GET(request: Request) {
  return orderRequest(new URL(request.url).searchParams.get("invoice_id") || "", "notify", {});
}
export const POST = GET;
