import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { PeriodId } from "@/lib/pricing";

const issuer = "https://rainydive-license-api.ssboroostore.workers.dev/v1/admin/licenses";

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

export function issuerReady() {
  return Boolean(issuerConfig());
}

export function authorized(input: unknown, password: string) {
  if (typeof input !== "string" || !input || input.length > 1024) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(input), digest(password));
}

// The Worker accepts days, not months. Clamp to the last day of the target month.
export function licenseDays(period: PeriodId, start = new Date()) {
  const months = { "1m": 1, "6m": 6, "1y": 12 }[period];
  const end = new Date(start);
  end.setUTCMonth(start.getUTCMonth() + months + 1, 0);
  end.setUTCDate(Math.min(start.getUTCDate(), end.getUTCDate()));
  return (end.getTime() - start.getTime()) / 86400000;
}
