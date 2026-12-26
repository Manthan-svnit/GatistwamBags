import { formatINR } from "@/lib/money";

export interface InvoiceItemSnapshot {
  product_name: string;
  variant_label: string;
  sku: string | null;
  quantity: number;
  unit_price_paise: number;
  line_total_paise: number;
}

export interface InvoiceBusinessSnapshot {
  brand: string;
  business_name: string;
  address: string;
  email: string;
  phone: string;
  gstin: string;
}

export interface InvoiceCustomerSnapshot {
  name: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  pin_code: string;
}

export interface InvoiceOrderSnapshot {
  order_number: string;
  payment_status: string;
  payment_method: string;
  subtotal_paise: number;
  shipping_paise: number;
  total_paise: number;
  currency: string;
  items: InvoiceItemSnapshot[];
}

export interface InvoiceRecord {
  id: string;
  orderId: string;
  invoiceNumber: string;
  invoiceDate: string;
  isGstInvoice: boolean;
  gstBlocked: boolean;
  business: InvoiceBusinessSnapshot;
  customer: InvoiceCustomerSnapshot;
  order: InvoiceOrderSnapshot;
  emailedAt: string | null;
  emailAttempts: number;
  cancelledAt?: string | null;
  cancelledReason?: string | null;
}

/**
 * Formats integer paise for built-in PDF Helvetica font (which lacks the U+20B9
 * rupee glyph) using Indian digit grouping, e.g. 12345600 -> "Rs. 1,23,456".
 */
export function formatINRForPdf(paise: number): string {
  return formatINR(paise).replace(/₹\s?/, "Rs. ");
}

export function mapRawInvoice(raw: Record<string, unknown>): InvoiceRecord | null {
  if (typeof raw.id !== "string" || typeof raw.invoice_number !== "string") {
    return null;
  }

  return {
    id: raw.id,
    orderId: String(raw.order_id ?? ""),
    invoiceNumber: raw.invoice_number,
    invoiceDate: String(raw.invoice_date ?? ""),
    isGstInvoice: Boolean(raw.is_gst_invoice),
    gstBlocked: Boolean(raw.gst_blocked),
    business: (raw.business_snapshot ?? {
      brand: "Gatistwam",
      business_name: "",
      address: "",
      email: "",
      phone: "",
      gstin: "",
    }) as InvoiceBusinessSnapshot,
    customer: (raw.customer_snapshot ?? {
      name: "",
      email: "",
      phone: "",
      address_line1: "",
      address_line2: null,
      city: "",
      state: "",
      pin_code: "",
    }) as InvoiceCustomerSnapshot,
    order: (raw.order_snapshot ?? {
      order_number: "",
      payment_status: "unpaid",
      payment_method: "Direct / Manual",
      subtotal_paise: 0,
      shipping_paise: 0,
      total_paise: 0,
      currency: "INR",
      items: [],
    }) as InvoiceOrderSnapshot,
    emailedAt: typeof raw.emailed_at === "string" ? raw.emailed_at : null,
    emailAttempts: typeof raw.email_attempts === "number" ? raw.email_attempts : 0,
    cancelledAt: typeof raw.cancelled_at === "string" ? raw.cancelled_at : null,
    cancelledReason: typeof raw.cancelled_reason === "string" ? raw.cancelled_reason : null,
  };
}
