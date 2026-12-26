import "server-only";
import { issuer } from "./license";

// Both Windows clients pin this public verification key.
const publicKey = "016800ad1238406672202b64ae5f06820dc9002ce4c262d77d8777ab4668d071";

export async function verifyIssuance(apiKey: string, product: string) {
  const tag = "Self-check/" + crypto.randomUUID();
  const machine = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  let key = "";
  let stage = "Лиценз үүсгэх";
  let success = false;
  const headers = { "Content-Type": "application/json", "X-Admin-Key": apiKey };
  const options = { redirect: "manual", cache: "no-store" } as const;
  try {
    const res = await fetch(issuer, {
      ...options, method: "POST", headers, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ product, notes: tag, customer_name: "RAINY self-check",
        plan: "diagnostic", days: 1, max_devices: 1 }),
    });
    if (!res.ok) throw new Error();
    const { license } = await res.json();
    // Cleanup is strictly scoped to the freshly issued, uniquely tagged record.
    if (license?.notes !== tag || !/^RAINY-([A-Z0-9]{4}-){2}[A-Z0-9]{4}$/.test(license.license_key)) throw new Error();
    key = license.license_key;
    if (license.product !== product || license.expires_at - license.created_at !== 86400) throw new Error();
    const pub = await crypto.subtle.importKey("raw", Buffer.from(publicKey, "hex"), "Ed25519", false, ["verify"]);
    for (const operation of ["activate", "verify"]) {
      stage = operation === "activate" ? "Идэвхжүүлэх" : "Дахин баталгаажуулах";
      const reply = await fetch(new URL("/v1/license/" + operation, issuer), {
        ...options, method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({ license_key: key, machine_hash: machine, product, device_label: "RAINY self-check" }),
      });
      if (!reply.ok) throw new Error();
      const { payload, signature } = await reply.json();
      stage = "Тоон гарын үсэг";
      if (!await crypto.subtle.verify("Ed25519", pub, Buffer.from(signature, "hex"), new TextEncoder().encode(payload))) throw new Error();
      const token = JSON.parse(payload);
      stage = "Эрх ба хугацаа";
      if (token.status !== "active" || token.machine_hash !== machine || token.product !== product ||
          token.license_key !== key || token.expires_at !== license.expires_at ||
          !(token.offline_grace_until > token.server_time)) throw new Error();
    }
    success = true;
  } catch {
    success = false;
  } finally {
    if (key) {
      try {
        const cleared = await fetch(issuer + "/" + key, {
          ...options, method: "DELETE", headers, signal: AbortSignal.timeout(8000),
        });
        if (!cleared.ok || !(await cleared.json()).deleted) throw new Error();
      } catch {
        success = false;
        stage = "Туршилтын бүртгэл цэвэрлэх · " + tag;
      }
    }
  }
  return { product, success, stage: success ? "Идэвхжүүлэлт, гарын үсэг, хугацаа баталгаажлаа" : stage };
}
