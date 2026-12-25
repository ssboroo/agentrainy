import type { PlanId } from "@/lib/pricing";

const PREFIX: Record<PlanId, string> = {
  lens: "RLNS",
  dive: "RDIV",
  bundle: "RBND",
  business: "RBIZ",
  corporate: "RCOR",
};

function chunk(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function createLicenseKey(planId: PlanId): string {
  return `${PREFIX[planId]}-${chunk()}-${chunk()}-${chunk()}`;
}

export function createInvoiceNumber(): string {
  return `RNY-${Date.now().toString(36).toUpperCase()}-${chunk()}`;
}
