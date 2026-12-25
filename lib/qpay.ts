import QRCode from "qrcode";
import { createInvoiceNumber, createLicenseKey } from "@/lib/license";
import {
  formatMnt,
  getPeriod,
  getPlan,
  type PeriodId,
  type PlanId,
} from "@/lib/pricing";
import {
  getInvoice,
  markInvoicePaid,
  saveInvoice,
  type StoredInvoice,
} from "@/lib/qpay-store";

const QPAY_BASE = "https://merchant.qpay.mn/v2";

export type QPayConfig = {
  username: string;
  password: string;
  invoiceCode: string;
  callbackUrl: string;
};

export type InvoiceRequest = {
  planId: PlanId;
  periodId: PeriodId;
  email: string;
  companyName?: string;
  registerNumber?: string;
};

export type InvoiceResponse = {
  invoiceId: string;
  senderInvoiceNo: string;
  amount: number;
  amountLabel: string;
  demo: boolean;
  qrSvg: string;
  qrText: string;
  planName: string;
  periodLabel: string;
  banks: { name: string; url?: string }[];
};

const DEMO_BANKS = [
  { name: "Хаан банк" },
  { name: "Голомт" },
  { name: "ХХБ" },
  { name: "Төрийн банк" },
  { name: "SocialPay" },
];

export function getQPayConfig(): QPayConfig | null {
  const username = process.env.QPAY_USERNAME?.trim();
  const password = process.env.QPAY_PASSWORD?.trim();
  const invoiceCode = process.env.QPAY_INVOICE_CODE?.trim();
  const callbackUrl = process.env.QPAY_CALLBACK_URL?.trim();
  if (!username || !password || !invoiceCode || !callbackUrl) {
    return null;
  }
  return { username, password, invoiceCode, callbackUrl };
}

async function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, {
    type: "svg",
    margin: 1,
    width: 220,
    color: { dark: "#090D16", light: "#00000000" },
  });
}

async function getAccessToken(config: QPayConfig): Promise<string> {
  const auth = Buffer.from(`${config.username}:${config.password}`).toString(
    "base64",
  );
  const response = await fetch(`${QPAY_BASE}/auth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    throw new Error("QPay token request failed");
  }
  const data = (await response.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("QPay token missing");
  }
  return data.access_token;
}

type QPayInvoiceApi = {
  invoice_id?: string;
  qr_text?: string;
  urls?: { name?: string; description?: string; link?: string }[];
};

async function createRemoteInvoice(
  config: QPayConfig,
  invoice: StoredInvoice,
): Promise<QPayInvoiceApi> {
  const token = await getAccessToken(config);
  const plan = getPlan(invoice.planId);
  const period = getPeriod(invoice.periodId);
  const response = await fetch(`${QPAY_BASE}/invoice`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      invoice_code: config.invoiceCode,
      sender_invoice_no: invoice.senderInvoiceNo,
      invoice_receiver_code: "terminal",
      invoice_description: `${plan.name} · ${period.label}`,
      amount: invoice.amount,
      callback_url: `${config.callbackUrl}?invoice_id=${invoice.invoiceId}`,
    }),
  });
  if (!response.ok) {
    throw new Error("QPay invoice request failed");
  }
  return (await response.json()) as QPayInvoiceApi;
}

async function checkRemotePayment(
  config: QPayConfig,
  qpayInvoiceId: string,
): Promise<boolean> {
  const token = await getAccessToken(config);
  const response = await fetch(`${QPAY_BASE}/payment/check`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      object_type: "INVOICE",
      object_id: qpayInvoiceId,
    }),
  });
  if (!response.ok) {
    throw new Error("QPay payment check failed");
  }
  const data = (await response.json()) as {
    count?: number;
    rows?: unknown[];
    paid_amount?: number;
  };
  return Boolean((data.count && data.count > 0) || (data.rows && data.rows.length));
}

export async function createInvoice(
  input: InvoiceRequest,
): Promise<InvoiceResponse> {
  const plan = getPlan(input.planId);
  const period = getPeriod(input.periodId);
  const amount = plan.prices[input.periodId];
  const invoiceId = crypto.randomUUID();
  const senderInvoiceNo = createInvoiceNumber();
  const config = getQPayConfig();
  const demo = !config;

  const invoice: StoredInvoice = {
    invoiceId,
    senderInvoiceNo,
    planId: input.planId,
    periodId: input.periodId,
    amount,
    email: input.email,
    companyName: input.companyName,
    registerNumber: input.registerNumber,
    status: "pending",
    demo,
    qrText: `https://agent.rainy.studio/pay/${invoiceId}`,
    createdAt: Date.now(),
  };

  let banks = DEMO_BANKS;

  if (config) {
    const remote = await createRemoteInvoice(config, invoice);
    invoice.qpayInvoiceId = remote.invoice_id;
    invoice.qrText = remote.qr_text || invoice.qrText;
    if (remote.urls?.length) {
      banks = remote.urls.map((item) => ({
        name: item.description || item.name || "Банк",
        url: item.link,
      }));
    }
  }

  saveInvoice(invoice);

  return {
    invoiceId,
    senderInvoiceNo,
    amount,
    amountLabel: formatMnt(amount),
    demo,
    qrSvg: await qrSvg(invoice.qrText),
    qrText: invoice.qrText,
    planName: plan.name,
    periodLabel: period.label,
    banks,
  };
}

export async function checkInvoice(invoiceId: string, demoConfirm = false) {
  const invoice = getInvoice(invoiceId);
  if (!invoice) {
    return { ok: false as const, error: "Нэхэмжлэх олдсонгүй." };
  }

  if (invoice.status === "paid" && invoice.licenseKey) {
    return paidPayload(invoice);
  }

  const config = getQPayConfig();
  let paid = false;

  if (invoice.demo) {
    paid = demoConfirm;
  } else if (config && invoice.qpayInvoiceId) {
    paid = await checkRemotePayment(config, invoice.qpayInvoiceId);
  }

  if (!paid) {
    return {
      ok: true as const,
      paid: false,
      status: invoice.status,
      demo: invoice.demo,
    };
  }

  const licenseKey = invoice.licenseKey || createLicenseKey(invoice.planId);
  const updated = markInvoicePaid(invoice.invoiceId, licenseKey);
  return paidPayload(updated || invoice);
}

export async function confirmWebhook(invoiceId: string) {
  const invoice = getInvoice(invoiceId);
  if (!invoice) return null;
  if (invoice.status === "paid") return invoice;

  const config = getQPayConfig();
  if (!invoice.demo) {
    if (!config || !invoice.qpayInvoiceId) return invoice;
    const paid = await checkRemotePayment(config, invoice.qpayInvoiceId);
    if (!paid) return invoice;
  }

  const licenseKey = invoice.licenseKey || createLicenseKey(invoice.planId);
  return markInvoicePaid(invoiceId, licenseKey);
}

function paidPayload(invoice: StoredInvoice) {
  const plan = getPlan(invoice.planId);
  return {
    ok: true as const,
    paid: true,
    status: "paid" as const,
    demo: invoice.demo,
    licenseKey: invoice.licenseKey,
    email: invoice.email,
    planId: invoice.planId,
    planName: plan.name,
    fulfillment: plan.fulfillment,
    downloadLens:
      plan.fulfillment === "download" || plan.fulfillment === "mixed",
    preorderDive:
      plan.fulfillment === "preorder" || plan.fulfillment === "mixed",
  };
}
