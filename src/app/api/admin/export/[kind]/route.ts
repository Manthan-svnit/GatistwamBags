import { NextResponse } from "next/server";
import {
  buildOrdersCsv,
  buildProductsCsv,
  type ProductExportRow,
} from "@/lib/admin/csv-export";
import { listAdminOrders, type OrdersDbClient } from "@/lib/admin/orders";
import { checkAdminAccess, type AuthAdminClient } from "@/lib/auth/require-admin";
import { createSupabaseRouteClient } from "@/lib/auth/supabase-server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ kind: string }> },
) {
  const { kind } = await context.params;
  if (kind !== "orders" && kind !== "products") {
    return NextResponse.json({ error: "Invalid export type" }, { status: 400 });
  }

  const supabase = await createSupabaseRouteClient();
  const access = await checkAdminAccess(supabase as unknown as AuthAdminClient);
  if (!access.ok) {
    return NextResponse.json(
      { error: access.reason === "unauthenticated" ? "Authentication required" : "Admin access required" },
      { status: access.reason === "unauthenticated" ? 401 : 403 },
    );
  }

  // Enforce verified TOTP session (aal2) if this admin has enrolled 2FA.
  const aalRes = await supabase.auth.mfa?.getAuthenticatorAssuranceLevel?.();
  if (
    aalRes &&
    !aalRes.error &&
    aalRes.data?.nextLevel === "aal2" &&
    aalRes.data.currentLevel !== "aal2"
  ) {
    return NextResponse.json({ error: "Two-factor verification required" }, { status: 403 });
  }

  if (kind === "orders") {
    const orders = await listAdminOrders(supabase as unknown as OrdersDbClient);
    const csv = buildOrdersCsv(orders);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="gatistwam-orders-export.csv"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const [catRes, prodRes, varRes] = await Promise.all([
    supabase.from("categories").select("id, slug"),
    supabase
      .from("products")
      .select(
        "id, slug, name, category_id, status, short_description, description, material, dimensions, care, badges, is_new, is_featured, is_best_seller",
      )
      .order("name", { ascending: true }),
    supabase
      .from("product_variants")
      .select("product_id, sku, label, color, size, price_paise, mrp_paise, stock, is_active, sort_order")
      .order("sort_order", { ascending: true }),
  ]);

  if (catRes.error || prodRes.error || varRes.error) {
    return NextResponse.json({ error: "Could not export products" }, { status: 500 });
  }

  const catSlugById = new Map<string, string>(
    ((catRes.data ?? []) as Array<{ id: string; slug: string }>).map((c) => [c.id, c.slug]),
  );

  const variantsByProduct = new Map<
    string,
    Array<{
      sku: string | null;
      label: string | null;
      color: string | null;
      size: string | null;
      price_paise: number | null;
      mrp_paise: number | null;
      stock: number;
      is_active: boolean;
    }>
  >();

  for (const v of (varRes.data ?? []) as Array<{
    product_id: string;
    sku: string | null;
    label: string | null;
    color: string | null;
    size: string | null;
    price_paise: number | null;
    mrp_paise: number | null;
    stock: number;
    is_active: boolean;
  }>) {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push(v);
    variantsByProduct.set(v.product_id, list);
  }

  const rows: ProductExportRow[] = [];
  for (const p of (prodRes.data ?? []) as Array<{
    id: string;
    slug: string;
    name: string;
    category_id: string | null;
    status: string;
    short_description: string | null;
    description: string | null;
    material: string | null;
    dimensions: string | null;
    care: string | null;
    badges: string[] | null;
    is_new: boolean;
    is_featured: boolean;
    is_best_seller: boolean;
  }>) {
    const variants = variantsByProduct.get(p.id) ?? [];
    const base = {
      product_slug: p.slug,
      name: p.name,
      category_slug: p.category_id ? (catSlugById.get(p.category_id) ?? "") : "",
      status: p.status,
      short_description: p.short_description ?? "",
      description: p.description ?? "",
      material: p.material ?? "",
      dimensions: p.dimensions ?? "",
      care: p.care ?? "",
      badges: (p.badges ?? []).join(","),
      is_new: p.is_new,
      is_featured: p.is_featured,
      is_best_seller: p.is_best_seller,
    };

    if (variants.length === 0) {
      rows.push({
        ...base,
        variant_sku: "",
        variant_label: "",
        variant_color: "",
        variant_size: "",
        price_paise: null,
        mrp_paise: null,
        stock: null,
        variant_active: null,
      });
    } else {
      for (const v of variants) {
        rows.push({
          ...base,
          variant_sku: v.sku ?? "",
          variant_label: v.label ?? "",
          variant_color: v.color ?? "",
          variant_size: v.size ?? "",
          price_paise: v.price_paise,
          mrp_paise: v.mrp_paise,
          stock: v.stock,
          variant_active: v.is_active,
        });
      }
    }
  }

  const csv = buildProductsCsv(rows);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="gatistwam-products-export.csv"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
