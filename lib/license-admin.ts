import "server-only";
import { timingSafeEqual } from "node:crypto";

export function issuerConfig() {
  const endpoint = process.env.LICENSE_ISSUE_URL?.trim();
  const token = process.env.LICENSE_ISSUE_TOKEN?.trim();
  const admin = process.env.LICENSE_ADMIN_TOKEN?.trim();
  if (!endpoint || !token || !admin || admin.length < 32 || admin === token || !URL.canParse(endpoint)) return;
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return;
  return { url, token, admin };
}

export function issuerReady() {
  return Boolean(issuerConfig());
}

export function authorized(header: string | null, admin: string) {
  const expected = Buffer.from("Bearer " + admin);
  const received = Buffer.from(header ?? "");
  return expected.length === received.length && timingSafeEqual(expected, received);
}
