import { verifyIssuance } from "@/lib/license-check";
import { inventory, sessionExpiry, setSession, authorized, issuerConfig, licenseDays } from "@/lib/license-admin";
import { isPeriodId } from "@/lib/pricing";

function reply(body: object, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

// Best-effort per-isolate backoff for the password form.
const attempts = new Map<string, { count: number; until: number }>();

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
      ["cross-site", "same-site"].includes(request.headers.get("sec-fetch-site") || "")) return reply({},403);
  const data = await request.json().catch(() => null);
  if (data?.action === "logout") {
    await setSession();
    return reply({ok:true},200);
  }
  const config = issuerConfig();
  if (!config) return reply({ error: "Лицензийн холболт тохируулаагүй байна." }, 503);
  const ip = request.headers.get("cf-connecting-ip") || "local";
  const now = Date.now();
  const failed = attempts.get(ip);
  if (failed && failed.until > now && failed.count >= 6) {
    return reply({ error: "Нэг минутын дараа дахин оролдоно уу." }, 429);
  }
  const bearer = request.headers.get("authorization");
  const password = config.native ? data?.password : bearer?.startsWith("Bearer ") ? bearer.slice(7) : data?.password;
  const validUntil = await sessionExpiry(config.password);
  if (!validUntil && data?.action !== "login" && !password) return reply({error:"Дахин нэвтэрнэ үү."},401);
  if ((!validUntil || data?.action === "login") && !authorized(password, config.password)) {
    if (failed && failed.until > now) failed.count++;
    else {
      if (attempts.size >= 2048) attempts.delete(attempts.keys().next().value!);
      attempts.set(ip, { count: 1, until: now + 60000 });
    }
    return reply({ error: "Админ нууц үг буруу байна." }, 401);
  }
  attempts.delete(ip);
  if (data?.action === "login") return reply({ expires: await setSession(config.password) },200);
  if (data?.action === "list") {
    if (!validUntil) return reply({},401);
    if (!config.native) return reply({error:"Энэ сервер жагсаалт дэмжихгүй."},501);
    try {
      return reply({ rows: await inventory(config.key) },200);
    } catch {
      return reply({error:"Лицензийн жагсаалтыг татаж чадсангүй. Дахин шинэчилнэ үү."},502);
    }
  }
  if (config.native && data?.action === "diagnose") {
    const checks = await Promise.all(["rainy-lens", "rainydive"].map(product => verifyIssuance(config.key, product)));
    return reply({ checks }, checks.every(item => item.success) ? 200 : 502);
  }
  const name = typeof data?.customer_name === "string" ? data.customer_name.trim() : "";
  if (!name || name.length > 100 || !["rainydive", "rainy-lens"].includes(data.product) ||
      !isPeriodId(data.plan) || typeof data.request_id !== "string" || !/^[a-f0-9-]{36}$/i.test(data.request_id)) {
    return reply({ error: "Мэдээллээ шалгана уу." }, 400);
  }
  const payload = { customer_name: name, product: data.product, plan: data.plan };
  const headers = new Headers({ "Content-Type": "application/json" });
  if (config.native) headers.set("X-Admin-Key", config.key);
  else {
    headers.set("Authorization", "Bearer " + config.key);
    headers.set("Idempotency-Key", data.request_id);
  }
  try {
    const res = await fetch(config.url, {
      method: "POST", redirect: "manual", cache: "no-store",
      signal: AbortSignal.timeout(12000), headers,
      body: JSON.stringify(config.native ? {
        ...payload, days: licenseDays(data.plan), max_devices: 1,
      } : payload),
    });
    if (res.status === 401 || res.status === 403) {
      return reply({ error: "Лицензийн сервер сайтын хүсэлтийг зөвшөөрсөнгүй. Хоёр Worker-ийн холболтыг шалгана уу." }, 502);
    }
    const result = res.ok ? await res.json() : null;
    const license = config.native ? result?.license : result;
    if (result?.ok === true && typeof license?.license_key === "string" &&
        /^RAINY-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(license.license_key) &&
        (!config.native || (license.product === data.product && Number.isSafeInteger(license.expires_at) &&
          license.expires_at > now / 1000))) {
      return reply({ license_key: license.license_key, expires_at: license.expires_at }, 201);
    }
  } catch {
    // An interrupted POST may have succeeded. Never retry issuance automatically.
  }
  return reply({ error: "Лиценз үүссэн эсэхийг баталгаажуулж чадсангүй. Дахин оролдохоос өмнө серверийн бүртгэлийг шалгана уу." }, 502);
}
