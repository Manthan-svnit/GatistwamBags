import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { formatINRForPdf, type InvoiceRecord } from "./types";

// Vector bag logo paths extracted directly from public/brand/logo/Gatistwam (1).svg
// (pure SVG paths — zero fs reads, zero network fetches, 100% Workers compatible).
const LOGO_PATH_PINK =
  "M1024.76,582.08v-23.6c-21.2,17.24-47.57,26.27-75.27,25.63c-29.59-0.7-57.51-12.7-78.61-33.8c-0.32-0.32-0.62-0.62-0.92-0.94c-20.54-20.99-32.2-48.52-32.89-77.67c-0.73-31.31,10.9-60.89,32.75-83.26c15.64-16.02,35.08-26.88,56.33-31.78c3.84-0.89,7.75-1.57,11.7-2.06c4.74-0.59,9.54-0.88,14.4-0.88h88.56c-6.92-8.07-17.17-13.12-28.51-13.12h-5.39l-0.06-26.51c0-0.2,0-0.4-0.01-0.6c-0.38-0.01-0.77-0.02-1.15-0.02h-0.35l-0.12-0.01c-3,0.01-5.89,0.22-8.7,0.66c-0.26,0.04-0.5,0.07-0.76,0.12l0.07,26.36H857.46l-0.09-26.1c-0.1-38.29,30.91-69.39,69.19-69.39c19.06,0,36.34,7.71,48.86,20.2c4.33,4.32,8.09,9.23,11.15,14.57c1.07-0.23,2.16-0.43,3.25-0.61c2.76-0.48,5.6-0.82,8.48-1.03c-13.2-26.23-40.37-44.21-71.73-44.21c-44.35,0-80.27,35.95-80.27,80.26v0.21l0.06,26.1h-6.28c-19.33,0-35.5,14.68-37.35,33.93l-22.82,236.92c-2.05,21.33,14.72,39.8,36.15,39.8h32.84h11.25v-0.02h95.49C993.75,651.2,1024.76,620.19,1024.76,582.08z";
const LOGO_PATH_NAVY =
  "M1151.5,667.52l-23.19-236.92c-1.88-19.22-18.04-33.88-37.34-33.88h-5.39l-0.07-26.51c-0.11-44.25-36.01-80.07-80.26-80.07c-0.7,0-1.38,0.01-2.07,0.02c-3.84,0.1-7.63,0.46-11.32,1.1c-23.37,3.92-43.3,17.94-55.17,37.4h13.41c10.62-14.01,26.43-23.88,44.59-26.65c3.44-0.52,6.97-0.79,10.56-0.79c0.18,0,0.38,0,0.56,0.01c37.88,0.29,68.52,31.03,68.62,68.99l0.09,26.49h-129c-17.11,1.56-32.94,9.07-45.12,21.53c-13.75,14.08-21.08,32.69-20.61,52.41c0.9,38.1,32.63,69.83,70.73,70.73c19.68,0.49,38.33-6.86,52.41-20.61c14.09-13.77,21.84-32.18,21.84-51.88v-22.99c0-11.8,9.57-21.36,21.36-21.36c3.06,0,5.98,0.65,8.62,1.81c7.51,3.31,12.74,10.81,12.74,19.55V556.5v25.58c0,25.74-8.74,49.47-23.42,68.4c-20.47,26.41-52.49,43.43-88.41,43.43h-89.15c6.61,8.18,16.74,13.46,28.21,13.46h220.65C1136.81,707.37,1153.59,688.87,1151.5,667.52z";

function sanitizePdfText(value: string): string {
  // Built-in WinAnsi Helvetica cannot encode non-Latin1 glyphs like U+20B9.
  return value.replace(/₹/g, "Rs.").replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

function formatInvoiceDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function truncateText(value: string, maxLen: number): string {
  const clean = sanitizePdfText(value);
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}...` : clean;
}

export async function generateInvoicePdf(invoice: InvoiceRecord): Promise<Uint8Array> {
  if (invoice.gstBlocked) {
    throw new Error(
      "Invoice blocked: GSTIN is configured, so GST tax rules (HSN, rate, CGST/SGST/IGST) must be set up before generating invoices.",
    );
  }

  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const margin = 48;

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0.141, 0.129, 0.373); // #24215F
  const brand = rgb(0.627, 0.11, 0.361); // #A01C5C
  const ink = rgb(0.118, 0.106, 0.227); // #1E1B3A
  const muted = rgb(0.373, 0.357, 0.451); // #5F5B73
  const rule = rgb(0.902, 0.878, 0.902); // #E6E0E6

  let y = height - margin;

  // Top-left: vector bag icon + brand name + business details
  const iconScale = 0.085;
  page.drawSvgPath(LOGO_PATH_PINK, {
    x: margin - 740 * iconScale,
    y: y + 235 * iconScale,
    scale: iconScale,
    color: brand,
  });
  page.drawSvgPath(LOGO_PATH_NAVY, {
    x: margin - 740 * iconScale,
    y: y + 235 * iconScale,
    scale: iconScale,
    color: navy,
  });

  page.drawText("Gatistwam", {
    x: margin + 44,
    y: y - 18,
    size: 18,
    font: fontBold,
    color: navy,
  });

  // Top-right: "INVOICE" or "CANCELLED INVOICE" (NEVER "TAX INVOICE" without GSTIN)
  const heading = invoice.cancelledAt ? "CANCELLED INVOICE" : "INVOICE";
  const headingSize = invoice.cancelledAt ? 18 : 24;
  const headingColor = invoice.cancelledAt ? rgb(0.776, 0.157, 0.157) : brand;
  const headingWidth = fontBold.widthOfTextAtSize(heading, headingSize);
  page.drawText(heading, {
    x: width - margin - headingWidth,
    y: y - 20,
    size: headingSize,
    font: fontBold,
    color: headingColor,
  });

  y -= 52;

  const businessLines = [
    invoice.business.business_name && !/todo/i.test(invoice.business.business_name)
      ? invoice.business.business_name
      : "",
    invoice.business.address && !/todo/i.test(invoice.business.address)
      ? invoice.business.address
      : "",
    invoice.business.email && !/todo/i.test(invoice.business.email) ? invoice.business.email : "",
    invoice.business.phone && !/todo/i.test(invoice.business.phone) ? invoice.business.phone : "",
  ].filter(Boolean);

  for (const line of businessLines) {
    page.drawText(truncateText(line, 60), {
      x: margin,
      y,
      size: 9.5,
      font: fontRegular,
      color: muted,
    });
    y -= 13;
  }

  // Invoice metadata right column
  const metaX = width - margin - 200;
  let metaY = height - margin - 52;
  const metaRows: Array<[string, string]> = [
    ["Invoice No:", invoice.invoiceNumber],
    ["Date:", formatInvoiceDate(invoice.invoiceDate)],
    ["Order No:", invoice.order.order_number],
    ["Payment:", `${invoice.order.payment_method} (${invoice.order.payment_status})`],
  ];

  for (const [label, value] of metaRows) {
    page.drawText(label, { x: metaX, y: metaY, size: 9, font: fontBold, color: navy });
    page.drawText(sanitizePdfText(value), {
      x: metaX + 68,
      y: metaY,
      size: 9,
      font: fontRegular,
      color: ink,
    });
    metaY -= 14;
  }

  y = Math.min(y, metaY) - 18;

  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 1,
    color: rule,
  });

  if (invoice.cancelledAt) {
    const cancelRed = rgb(0.776, 0.157, 0.157);
    const cancelBg = rgb(0.992, 0.945, 0.945);
    y -= 14;
    const reasonText = invoice.cancelledReason?.trim();
    const bannerHeight = reasonText ? 42 : 28;
    page.drawRectangle({
      x: margin,
      y: y - bannerHeight,
      width: width - margin * 2,
      height: bannerHeight,
      color: cancelBg,
      borderColor: cancelRed,
      borderWidth: 1,
    });
    page.drawText(
      `CANCELLED on ${formatInvoiceDate(invoice.cancelledAt)} - This invoice is no longer valid.`,
      {
        x: margin + 10,
        y: y - 17,
        size: 9.5,
        font: fontBold,
        color: cancelRed,
      },
    );
    if (reasonText) {
      page.drawText(truncateText(`Reason: ${reasonText}`, 88), {
        x: margin + 10,
        y: y - 32,
        size: 8.5,
        font: fontRegular,
        color: cancelRed,
      });
    }
    y -= bannerHeight;

    // Subtle diagonal watermark
    page.drawText("CANCELLED", {
      x: width * 0.2,
      y: height * 0.36,
      size: 64,
      font: fontBold,
      color: cancelRed,
      opacity: 0.1,
      rotate: degrees(35),
    });
  }

  y -= 24;

  // Bill To / Ship To
  page.drawText("BILL TO / DELIVER TO", {
    x: margin,
    y,
    size: 8.5,
    font: fontBold,
    color: muted,
  });
  y -= 15;

  const addrLine = invoice.customer.address_line2
    ? `${invoice.customer.address_line1}, ${invoice.customer.address_line2}`
    : invoice.customer.address_line1;

  const customerLines = [
    invoice.customer.name,
    addrLine,
    `${invoice.customer.city}, ${invoice.customer.state} - ${invoice.customer.pin_code}`,
    `${invoice.customer.email} | +91 ${invoice.customer.phone}`,
  ];
  for (let i = 0; i < customerLines.length; i += 1) {
    page.drawText(truncateText(customerLines[i], 85), {
      x: margin,
      y,
      size: i === 0 ? 11 : 9.5,
      font: i === 0 ? fontBold : fontRegular,
      color: i === 0 ? ink : muted,
    });
    y -= 14;
  }

  y -= 18;

  // Items table header
  const colProduct = margin;
  const colSku = margin + 235;
  const colQty = margin + 325;
  const colPrice = margin + 370;
  const colTotal = width - margin;

  page.drawRectangle({
    x: margin,
    y: y - 6,
    width: width - margin * 2,
    height: 22,
    color: rgb(0.965, 0.949, 0.961), // soft tint
  });

  page.drawText("PRODUCT / VARIANT", { x: colProduct + 6, y, size: 8.5, font: fontBold, color: navy });
  page.drawText("SKU", { x: colSku, y, size: 8.5, font: fontBold, color: navy });
  page.drawText("QTY", { x: colQty, y, size: 8.5, font: fontBold, color: navy });
  page.drawText("PRICE", { x: colPrice, y, size: 8.5, font: fontBold, color: navy });
  const amtHead = "AMOUNT";
  page.drawText(amtHead, {
    x: colTotal - fontBold.widthOfTextAtSize(amtHead, 8.5) - 6,
    y,
    size: 8.5,
    font: fontBold,
    color: navy,
  });

  y -= 24;

  for (const item of invoice.order.items) {
    if (y < 140) break; // simple single-page guard for typical bag orders
    const label = `${item.product_name} (${item.variant_label})`;
    page.drawText(truncateText(label, 42), {
      x: colProduct + 6,
      y,
      size: 9.5,
      font: fontRegular,
      color: ink,
    });
    page.drawText(truncateText(item.sku ?? "-", 14), {
      x: colSku,
      y,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
    page.drawText(String(item.quantity), {
      x: colQty + 4,
      y,
      size: 9.5,
      font: fontRegular,
      color: ink,
    });
    page.drawText(formatINRForPdf(item.unit_price_paise), {
      x: colPrice,
      y,
      size: 9.5,
      font: fontRegular,
      color: ink,
    });
    const lineAmt = formatINRForPdf(item.line_total_paise);
    page.drawText(lineAmt, {
      x: colTotal - fontRegular.widthOfTextAtSize(lineAmt, 9.5) - 6,
      y,
      size: 9.5,
      font: fontRegular,
      color: ink,
    });

    y -= 8;
    page.drawLine({
      start: { x: margin, y },
      end: { x: width - margin, y },
      thickness: 0.5,
      color: rule,
    });
    y -= 16;
  }

  y -= 10;

  // Totals (NO tax lines when no GSTIN)
  const totalsLabelX = width - margin - 180;
  const subtotalText = formatINRForPdf(invoice.order.subtotal_paise);
  const shippingText =
    invoice.order.shipping_paise === 0 ? "Free" : formatINRForPdf(invoice.order.shipping_paise);
  const totalText = formatINRForPdf(invoice.order.total_paise);

  page.drawText("Subtotal", { x: totalsLabelX, y, size: 10, font: fontRegular, color: muted });
  page.drawText(subtotalText, {
    x: colTotal - fontRegular.widthOfTextAtSize(subtotalText, 10) - 6,
    y,
    size: 10,
    font: fontRegular,
    color: ink,
  });
  y -= 18;

  page.drawText("Shipping", { x: totalsLabelX, y, size: 10, font: fontRegular, color: muted });
  page.drawText(shippingText, {
    x: colTotal - fontRegular.widthOfTextAtSize(shippingText, 10) - 6,
    y,
    size: 10,
    font: fontRegular,
    color: ink,
  });
  y -= 10;

  page.drawLine({
    start: { x: totalsLabelX, y },
    end: { x: colTotal, y },
    thickness: 1,
    color: navy,
  });
  y -= 20;

  page.drawText("Total", { x: totalsLabelX, y, size: 12, font: fontBold, color: navy });
  page.drawText(totalText, {
    x: colTotal - fontBold.widthOfTextAtSize(totalText, 12) - 6,
    y,
    size: 12,
    font: fontBold,
    color: brand,
  });

  // Footer note
  page.drawText("Thank you for supporting handmade bags from Gatistwam.", {
    x: margin,
    y: 52,
    size: 9,
    font: fontRegular,
    color: muted,
  });

  return doc.save();
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
