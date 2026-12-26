import { authorized, issuerConfig } from "@/lib/license-admin";
import { isPeriodId } from "@/lib/pricing";

function reply(body: object, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const config = issuerConfig();
  if (!config) return reply({ error: "Лицензийн холболт тохируулаагүй байна." }, 503);
  if (!authorized(request.headers.get("authorization"), config.admin)) {
    return reply({ error: "Админ эрх баталгаажаагүй." }, 401);
  }
  const data = await request.json().catch(() => null);
  const name = typeof data?.customer_name === "string" ? data.customer_name.trim() : "";
  if (!name || name.length > 100 || !["rainydive", "rainy-lens"].includes(data.product) ||
      !isPeriodId(data.plan) || typeof data.request_id !== "string" || !/^[a-f0-9-]{36}$/i.test(data.request_id ?? "")) {
    return reply({ error: "Мэдээллээ шалгана уу." }, 400);
  }
  try {
    const res = await fetch(config.url, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: "Bearer " + config.token,
        "Content-Type": "application/json",
        "Idempotency-Key": data.request_id,
      },
      body: JSON.stringify({ customer_name: name, product: data.product, plan: data.plan }),
    });
    const result = res.ok ? await res.json() : null;
    if (result?.ok === true && typeof result.license_key === "string" &&
        /^RAINY-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(result.license_key)) {
      return reply({ license_key: result.license_key }, 201);
    }
  } catch {
    // Never forward credentials, upstream errors or unverified keys.
  }
  return reply({ error: "Лиценз үүссэн эсэхийг баталгаажуулж чадсангүй. Дахин оролдохоос өмнө серверийн бүртгэлийг шалгана уу." }, 502);
}
