import type { PeriodId, PlanId } from "@/lib/pricing";

export type InvoiceStatus = "pending" | "paid" | "failed";

export type StoredInvoice = {
  invoiceId: string;
  senderInvoiceNo: string;
  planId: PlanId;
  periodId: PeriodId;
  amount: number;
  email: string;
  companyName?: string;
  registerNumber?: string;
  status: InvoiceStatus;
  demo: boolean;
  qrText: string;
  licenseKey?: string;
  createdAt: number;
  paidAt?: number;
  qpayInvoiceId?: string;
};

type Store = {
  invoices: Map<string, StoredInvoice>;
};

const globalStore = globalThis as typeof globalThis & {
  __rainyQpayStore?: Store;
};

function store(): Store {
  if (!globalStore.__rainyQpayStore) {
    globalStore.__rainyQpayStore = { invoices: new Map() };
  }
  return globalStore.__rainyQpayStore;
}

export function saveInvoice(invoice: StoredInvoice): StoredInvoice {
  store().invoices.set(invoice.invoiceId, invoice);
  return invoice;
}

export function getInvoice(invoiceId: string): StoredInvoice | undefined {
  return store().invoices.get(invoiceId);
}

export function markInvoicePaid(
  invoiceId: string,
  licenseKey: string,
): StoredInvoice | undefined {
  const invoice = getInvoice(invoiceId);
  if (!invoice) return undefined;
  invoice.status = "paid";
  invoice.licenseKey = licenseKey;
  invoice.paidAt = Date.now();
  store().invoices.set(invoiceId, invoice);
  return invoice;
}

export function findInvoiceBySenderNo(
  senderInvoiceNo: string,
): StoredInvoice | undefined {
  for (const invoice of store().invoices.values()) {
    if (invoice.senderInvoiceNo === senderInvoiceNo) return invoice;
  }
  return undefined;
}
