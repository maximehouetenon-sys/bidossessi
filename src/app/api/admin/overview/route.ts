import fs from "node:fs";
import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { DB_PATH, getDb } from "@/lib/db";
import { decryptSensitive } from "@/lib/security";
import { ensureSeeded, getStoreSettings } from "@/lib/seed";

export const runtime = "nodejs";

export async function GET() {
  ensureSeeded();
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Accès réservé à l'administration." }, { status: 403 });
  }

  const db = getDb();

  const stats = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN order_status != 'CANCELLED' THEN total_fcfa ELSE 0 END), 0) as totalRevenue,
         COUNT(*) as totalOrders,
         SUM(CASE WHEN order_status = 'PENDING' THEN 1 ELSE 0 END) as pendingOrders,
         SUM(CASE WHEN fulfillment_type = 'PICKUP' THEN 1 ELSE 0 END) as pickupOrders,
         SUM(CASE WHEN fulfillment_type = 'DELIVERY' THEN 1 ELSE 0 END) as deliveryOrders
       FROM orders`
    )
    .get() as {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    pickupOrders: number;
    deliveryOrders: number;
  };

  const clientCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'CLIENT'").get() as {
      cnt: number;
    }
  ).cnt;

  const categories = db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.gradient, c.image_url as imageUrl, c.sort_order as sortOrder,
              COUNT(p.id) as productCount
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all();

  const rawProducts = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ORDER BY p.created_at DESC, p.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const products = rawProducts.map((p) => ({
    id: p.id,
    categoryId: p.category_id,
    categoryName: p.category_name,
    categorySlug: p.category_slug,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    description: p.description,
    retailPrice: p.retail_price,
    wholesalePrice: p.wholesale_price,
    wholesaleMinQty: p.wholesale_min_qty,
    stock: p.stock,
    imageUrl: p.image_url,
    gallery: safeParse(p.gallery_json as string),
    variants: safeParse(p.variants_json as string),
    badge: p.badge,
    isFeatured: Boolean(p.is_featured),
    isActive: Boolean(p.is_active),
    originTag: p.origin_tag,
  }));

  const rawOrders = db
    .prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 100")
    .all() as Array<Record<string, unknown>>;
  const getItems = db.prepare("SELECT * FROM order_items WHERE order_id = ?");
  const orders = rawOrders.map((o) => ({
    ...o,
    customer_phone: decryptSensitive(String(o.customer_phone ?? "")),
    address: decryptSensitive(String(o.address ?? "")),
    items: getItems.all(o.id as number),
  }));

  const rawCampaigns = db
    .prepare("SELECT * FROM campaigns ORDER BY id DESC")
    .all() as Array<Record<string, unknown>>;
  const campaigns = rawCampaigns.map((c) => ({
    id: Number(c.id),
    title: String(c.title),
    message: String(c.message),
    badgeText: String(c.badge_text),
    promoCode: String(c.promo_code),
    discountPercent: Number(c.discount_percent),
    placement: c.placement === "MARQUEE" ? "MARQUEE" : "PROMO_STRIP",
    isActive: Boolean(c.is_active),
    createdAt: String(c.created_at),
  }));

  const auditLogs = db
    .prepare(
      `SELECT a.id, a.action, a.target_type, a.target_id, a.details_json, a.ip_hint, a.created_at,
              u.email as actor_email
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_id
       ORDER BY a.id DESC
       LIMIT 50`
    )
    .all();

  let dbSizeBytes = 0;
  try {
    dbSizeBytes = fs.statSync(DB_PATH).size;
  } catch {
    dbSizeBytes = 0;
  }

  return NextResponse.json({
    stats: {
      totalRevenue: stats.totalRevenue ?? 0,
      totalOrders: stats.totalOrders ?? 0,
      pendingOrders: stats.pendingOrders ?? 0,
      pickupOrders: stats.pickupOrders ?? 0,
      deliveryOrders: stats.deliveryOrders ?? 0,
      clientCount,
      lowStockCount: products.filter((p) => (p.stock as number) <= 5).length,
    },
    databaseInfo: {
      engine: "SQLite (WAL + Chiffrement AES-256-GCM des PII)",
      file: "data/store.db",
      sizeBytes: dbSizeBytes,
      fedapayConfigured: Boolean(process.env.FEDAPAY_SECRET_KEY?.trim()),
      fedapayEnv: process.env.FEDAPAY_ENV === "live" ? "live" : "sandbox",
      webhookSecretConfigured: Boolean(process.env.FEDAPAY_WEBHOOK_SECRET?.trim()),
    },
    categories,
    products,
    orders,
    campaigns,
    auditLogs,
    settings: getStoreSettings(),
  });
}

function safeParse(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
