import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { issuer } from "./license";
export { licenseDays } from "./license";

export function issuerConfig() {
  const password = process.env.ADMIN_PASSWORD;
  const key = process.env.ADMIN_API_KEY;
  if (password?.trim() && key?.trim()) {
    return { url: issuer, key, password, native: true };
  }

  // Keep custom adapters separate. Never send the production key to a custom URL.
  const endpoint = process.env.LICENSE_ISSUE_URL?.trim();
  const token = process.env.LICENSE_ISSUE_TOKEN?.trim();
  const admin = process.env.LICENSE_ADMIN_TOKEN?.trim();
  if (!endpoint || !token || !admin || admin.length < 32 || admin === token || !URL.canParse(endpoint)) return;
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return;
  return { url: url.href, key: token, password: admin, native: false };
}

export function authorized(input: unknown, password: string) {
  if (typeof input !== "string" || !input || input.length > 1024) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(input), digest(password));
}

import { createHmac } from "node:crypto";
import { cookies } from "next/headers";

const cookie = "__Host-rainy-admin";
const lifetime = 1800;
function sign(id: string, key: string) {
  return createHmac("sha256", key).update("admin-session-v1/" + id).digest("hex");
}

export async function sessionExpiry(key: string) {
  const value = (await cookies()).get(cookie)?.value || "";
  const [end, nonce, mac] = value.split(".");
  const expires = Number(end);
  if (!nonce || !Number.isSafeInteger(expires) || expires <= Date.now() ||
      !authorized(mac, sign(end + "." + nonce, key))) return 0;
  return expires;
}

export async function setSession(key?: string) {
  const expires = Date.now() + lifetime * 1000;
  const id = expires + "." + crypto.randomUUID();
  (await cookies()).set(cookie, key ? id + "." + sign(id, key) : "", {
    httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: key ? lifetime : 0,
  });
  return expires;
}

export async function inventory(key: string) {
  const groups = await Promise.all(["rainy-lens", "rainydive"].map(async product => {
    const response = await fetch(issuer + "?product=" + product, {
      headers: { "X-Admin-Key": key }, signal: AbortSignal.timeout(10000),
      redirect: "manual", cache: "no-store",
    });
    if (!response.ok) throw new Error();
    const { licenses } = await response.json();
    if (!Array.isArray(licenses)) throw new Error();
    return licenses.filter(row => row.product === product && typeof row.license_key === "string")
      .map(row => ({
        product, key: String(row.license_key), name: String(row.customer_name || ""),
        email: String(row.customer_email || ""), plan: String(row.plan || ""),
        created: Number(row.created_at), expires: Number(row.expires_at) || null,
        devices: row.active_devices == null ? null : Number(row.active_devices),
        max: Number(row.max_devices), revoked: Boolean(Number(row.revoked)),
        qpay: String(row.notes || "").startsWith("QPay/"),
      }));
  }));
  return groups.flat().sort((a,b) => b.created - a.created);
}
