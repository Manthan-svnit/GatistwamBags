import { describe, expect, it } from "vitest";
import { buildOrdersCsv, buildProductsCsv, sanitizeCsvCell } from "./csv-export";

describe("CSV export formula-injection protection", () => {
  it("neutralizes dangerous formula prefixes including after leading spaces", () => {
    expect(sanitizeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(sanitizeCsvCell("+1+1")).toBe("'+1+1");
    expect(sanitizeCsvCell("-10")).toBe("'-10");
    expect(sanitizeCsvCell("@cmd")).toBe("'@cmd");
    expect(sanitizeCsvCell("\t=1")).toBe("'\t=1");
    expect(sanitizeCsvCell("  =HYPERLINK('http://evil')")).toBe(
      "'  =HYPERLINK('http://evil')",
    );
    expect(sanitizeCsvCell('Hello, "World"')).toBe('"Hello, ""World"""');
    expect(sanitizeCsvCell("Plain text")).toBe("Plain text");
  });

  it("exports orders and products with safe rupee formatting and sanitized cells", () => {
    const ordersCsv = buildOrdersCsv([
      {
        id: "o-1",
        orderNumber: "GTW-12345678",
        status: "pending",
        paymentStatus: "unpaid",
        contactName: "=EVIL()",
        contactEmail: "a@b.com",
        contactPhone: "9876543210",
        city: "Ahmedabad",
        state: "Gujarat",
        subtotalPaise: 50000,
        shippingPaise: 9900,
        totalPaise: 59900,
        createdAt: "2026-12-26T00:00:00.000Z",
      },
    ]);
    expect(ordersCsv).toContain("'=EVIL()");
    expect(ordersCsv).toContain("500,99,599");
    expect(ordersCsv).not.toMatch(/,=EVIL/);

    const productsCsv = buildProductsCsv([
      {
        product_slug: "royal-x-bag",
        name: "+Royal Bag",
        category_slug: "velvet-bags",
        status: "published",
        short_description: "Soft velvet",
        description: "Handmade bag",
        material: "Velvet",
        dimensions: "18x16",
        care: "Spot clean",
        badges: "handmade,eco",
        is_new: true,
        is_featured: false,
        is_best_seller: false,
        variant_sku: "RX-1",
        variant_label: "Green",
        variant_color: "Green",
        variant_size: "Large",
        price_paise: 20000,
        mrp_paise: 25000,
        stock: 5,
        variant_active: true,
      },
    ]);
    expect(productsCsv).toContain("'+Royal Bag");
    expect(productsCsv).toContain(",200,250,5,true");
  });
});
