import { issuer, licenseDays } from "./license";
import { getPlan, getPeriod, type PeriodId } from "./pricing";

type Env = {
  QPAY_USERNAME: string;
  QPAY_PASSWORD: string;
  QPAY_INVOICE_CODE: string;
  QPAY_CALLBACK_URL?: string;
  ADMIN_API_KEY: string;
};
type Storage = {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
  setAlarm(time: number): Promise<void>;
  deleteAlarm(): Promise<void>;
};
type Order = {
  id: string; claim: string; email: string; period: PeriodId; plan: "lens" | "dive";
  created: number; amount: number; remoteId: string; paymentId?: string;
  state: "pending" | "issuing" | "issued"; key?: string; expires?: number;
  lastCheck?: number;
};
type Payment = {
  payment_amount: string | number; payment_id: string; payment_status: string;
  payment_currency: string; object_id?: string; invoice_id?: string;
};

const base = "https://merchant.qpay.mn/v2";
const callback = "https://agent.rainy.studio/api/qpay/webhook";
const json = (data: object, status = 200) => Response.json(data, {
  status, headers: { "Cache-Control": "private, no-store" },
});

export function verifiedPayment(data: { paid_amount?: number; rows?: Payment[] }, order: Order) {
  if (Number(data.paid_amount) !== order.amount || !Array.isArray(data.rows)) return;
  return data.rows.find(row =>
    row.payment_status === "PAID" && row.payment_currency === "MNT" &&
    typeof row.payment_id === "string" && row.payment_id.length > 0 &&
    (!row.object_id || row.object_id === order.remoteId) &&
    (!row.invoice_id || row.invoice_id === order.remoteId) &&
    /^\d+(\.0+)?$/.test(String(row.payment_amount)) && Number(row.payment_amount) === order.amount
  );
}

// One SQLite-backed Durable Object per unguessable order ID. Only the server
// can invoke this binding. Alarms and callbacks share the same serialized queue.
export class CheckoutOrder {
  private storage: Storage;
  private env: Env;
  private tail: Promise<void> = Promise.resolve();

  constructor(state: {storage: Storage}, env: Env) {
    this.storage = state.storage;
    this.env = env;
  }

  private run<T>(task: () => Promise<T>) {
    const next = this.tail.then(task);
    this.tail = next.then(() => {}, () => {});
    return next;
  }

  private async qpay(path: string, body: object, bearer?: string) {
    const auth = bearer ? "Bearer " + bearer :
      "Basic " + btoa(this.env.QPAY_USERNAME + ":" + this.env.QPAY_PASSWORD);
    const res = await fetch(base + path, {
      method: "POST", headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify(body), redirect: "manual", signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error("QPay unavailable");
    return res.json();
  }

  private async token() {
    const data = await this.qpay("/auth/token", {});
    if (!data.access_token) throw new Error("No payment token");
    return data.access_token;
  }

  private async create(order: Order) {
    const plan = getPlan(order.plan);
    order.amount = plan.prices[order.period];
    order.created = Date.now();
    order.state = "pending";
    const url = new URL(this.env.QPAY_CALLBACK_URL || callback);
    if (url.protocol !== "https:" || url.pathname !== "/api/qpay/webhook") throw new Error("Callback");
    url.searchParams.set("invoice_id", order.id);
    const remote = await this.qpay("/invoice", {
      invoice_code: this.env.QPAY_INVOICE_CODE, sender_invoice_no: order.id.replaceAll("-", ""),
      invoice_receiver_code: "terminal", invoice_description: plan.name + " · " + getPeriod(order.period).label,
      amount: order.amount, callback_url: url.href, allow_partial: false, allow_exceed: false,
    }, await this.token());
    if (!remote.invoice_id || !remote.qr_text) throw new Error("Invalid invoice");
    order.remoteId = remote.invoice_id;
    await this.storage.put("order", order);
    await this.storage.setAlarm(Date.now() + 60000);
    return json({ invoiceId: order.id, claim: order.claim, amount: order.amount,
      qrText: remote.qr_text, banks: Array.isArray(remote.urls) ? remote.urls : [] });
  }

  private async fulfill(order: Order, recover: boolean) {
    const product = order.plan === "lens" ? "rainy-lens" : "rainydive";
    const notes = "QPay/" + order.id;
    const headers = { "X-Admin-Key": this.env.ADMIN_API_KEY, "Content-Type": "application/json" };
    // The issuer has no idempotency guarantee. Record intent before POST.
    // If the response is lost, only look up that exact order. Never POST twice.
    const res = await fetch(recover ? issuer + "?product=" + product : issuer, {
      method: recover ? "GET" : "POST", headers, redirect: "manual",
      signal: AbortSignal.timeout(10000), cache: "no-store",
      body: recover ? undefined : JSON.stringify({
        product, notes, customer_name: order.email, customer_email: order.email,
        plan: order.period, days: licenseDays(order.period), max_devices: 1,
      }),
    });
    if (!res.ok) return;
    const data = await res.json();
    if (!data.ok) return;
    const license = recover ? data.licenses?.find((l: {notes: string}) => l.notes === notes) : data.license;
    if (license?.product !== product || license.notes !== notes || license.revoked ||
        license.customer_email !== order.email || license.plan !== order.period ||
        !Number.isSafeInteger(license.expires_at) || license.expires_at <= Date.now()/1000 ||
        !/^RAINY-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(license.license_key)) return;
    order.key = license.license_key;
    order.expires = license.expires_at;
    order.state = "issued";
    await this.storage.put("order", order);
    await this.storage.deleteAlarm();
  }

  private async refresh(order: Order) {
    const now = Date.now();
    if (order.state === "issued" || now - (order.lastCheck || 0) < 4000) return;
    order.lastCheck = now;
    await this.storage.put("order", order);
    if (order.state === "issuing") return this.fulfill(order, true);
    const payment = verifiedPayment(await this.qpay("/payment/check", {
      object_type: "INVOICE", object_id: order.remoteId, offset: { page_number: 1, page_limit: 100 },
    }, await this.token()), order);
    if (!payment) return;
    order.state = "issuing";
    order.paymentId = payment.payment_id;
    await this.storage.put("order", order);
    await this.fulfill(order, false);
  }

  async alarm() {
    return this.run(async () => {
      const order = await this.storage.get<Order>("order");
      if (!order || order.state === "issued") return;
      const age = Date.now() - order.created;
      if (age < 86400000) await this.storage.setAlarm(Date.now() + (age < 600000 ? 60000 : 1800000));
      await this.refresh(order);
    });
  }

  async fetch(request: Request) {
    return this.run(async () => {
      const path = new URL(request.url).pathname;
      const data = await request.json();
      const order = await this.storage.get<Order>("order");
      if (path === "/create" && !order) return this.create(data);
      if (!order || (path !== "/notify" && data.claim !== order.claim)) {
        return json({ error: "Нэхэмжлэх олдсонгүй." }, 404);
      }
      await this.refresh(order);
      if (path === "/notify") return json({ok:true});
      return json({ ok: true, paid: order.state === "issued", status: order.state,
        licenseKey: order.key, expiresAt: order.expires, downloadLens: order.plan === "lens",
        downloadDive: order.plan === "dive" });
    });
  }
}
