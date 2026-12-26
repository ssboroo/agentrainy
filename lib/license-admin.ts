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
