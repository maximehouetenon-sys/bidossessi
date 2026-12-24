import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded, getActiveCampaigns, getStoreSettings } from "@/lib/seed";
import type { CategoryDTO, ProductDTO } from "@/lib/format";

export const runtime = "nodejs";

export async function GET(req: Request) {
  ensureSeeded();
  const db = getDb();
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const categorySlug = (url.searchParams.get("category") ?? "").trim();

  const catRows = db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.gradient, c.image_url, c.sort_order,
              COUNT(CASE WHEN p.is_active = 1 THEN 1 END) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all() as Array<{
    id: number;
    name: string;
    slug: string;
    description: string;
    gradient: CategoryDTO["gradient"];
    image_url: string;
    sort_order: number;
    product_count: number;
  }>;

  const categories: CategoryDTO[] = catRows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    gradient: c.gradient,
    imageUrl: c.image_url,
    sortOrder: c.sort_order,
    productCount: c.product_count,
  }));

  const prodRows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1
       ORDER BY p.is_featured DESC, p.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  let products: ProductDTO[] = prodRows.map((p) => ({
    id: Number(p.id),
    categoryId: Number(p.category_id),
    categoryName: String(p.category_name),
    categorySlug: String(p.category_slug),
    name: String(p.name),
    slug: String(p.slug),
    sku: String(p.sku),
    description: String(p.description),
    retailPrice: Number(p.retail_price),
    wholesalePrice: Number(p.wholesale_price),
    wholesaleMinQty: Number(p.wholesale_min_qty),
    stock: Number(p.stock),
    imageUrl: String(p.image_url),
    gallery: safeParseArray(String(p.gallery_json ?? "[]")),
    variants: safeParseArray(String(p.variants_json ?? "[]")),
    badge: String(p.badge ?? ""),
    isFeatured: Boolean(p.is_featured),
    isActive: Boolean(p.is_active),
    originTag: String(p.origin_tag ?? "Import Direct Chine"),
  }));

  if (categorySlug && categorySlug !== "all") {
    products = products.filter((p) => p.categorySlug === categorySlug);
  }
  if (q) {
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({
    categories,
    products,
    campaigns: getActiveCampaigns(),
    settings: getStoreSettings(),
  });
}

function safeParseArray(raw: string): string[] {
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
