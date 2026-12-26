import type { AdminOrderSummary } from "./orders";
import { CSV_HEADERS } from "./csv-import";
import { formatPaiseForInput } from "./products";

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel/Sheets/Calc) by
 * prefixing values starting with =, +, -, @, tab, or CR with a single quote,
 * then applies standard RFC-4180 quoting.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let str = String(value);

  // Neutralize formula prefixes (also check after leading whitespace)
  const trimmedStart = str.replace(/^ +/, "");
  if (FORMULA_PREFIX_REGEX.test(str) || FORMULA_PREFIX_REGEX.test(trimmedStart)) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvDocument(headers: readonly string[], rows: unknown[][]): string {
  const lines = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(",")),
  ];
  return lines.join("\r\n");
}

export const ORDERS_EXPORT_HEADERS = [
  "order_number",
  "created_at",
  "status",
  "payment_status",
  "customer_name",
  "customer_email",
  "customer_phone",
  "city",
  "state",
  "subtotal_rupees",
  "shipping_rupees",
  "total_rupees",
] as const;

export function buildOrdersCsv(orders: AdminOrderSummary[]): string {
  const rows = orders.map((order) => [
    order.orderNumber,
    order.createdAt,
    order.status,
    order.paymentStatus,
    order.contactName,
    order.contactEmail,
    order.contactPhone,
    order.city,
    order.state,
    formatPaiseForInput(order.subtotalPaise),
    formatPaiseForInput(order.shippingPaise),
    formatPaiseForInput(order.totalPaise),
  ]);
  return buildCsvDocument(ORDERS_EXPORT_HEADERS, rows);
}

export interface ProductExportRow {
  product_slug: string;
  name: string;
  category_slug: string;
  status: string;
  short_description: string;
  description: string;
  material: string;
  dimensions: string;
  care: string;
  badges: string;
  is_new: boolean;
  is_featured: boolean;
  is_best_seller: boolean;
  variant_sku: string;
  variant_label: string;
  variant_color: string;
  variant_size: string;
  price_paise: number | null;
  mrp_paise: number | null;
  stock: number | null;
  variant_active: boolean | null;
}

export function buildProductsCsv(items: ProductExportRow[]): string {
  const rows = items.map((item) => [
    item.product_slug,
    item.name,
    item.category_slug,
    item.status,
    item.short_description,
    item.description,
    item.material,
    item.dimensions,
    item.care,
    item.badges,
    item.is_new,
    item.is_featured,
    item.is_best_seller,
    item.variant_sku,
    item.variant_label,
    item.variant_color,
    item.variant_size,
    formatPaiseForInput(item.price_paise),
    formatPaiseForInput(item.mrp_paise),
    item.stock ?? "",
    item.variant_active ?? "",
  ]);
  return buildCsvDocument(CSV_HEADERS, rows);
}
