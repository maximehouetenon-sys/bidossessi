import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "bidossessi-data")
  : path.join(process.cwd(), "data");
export const DB_PATH = path.join(DATA_DIR, "store.db");

declare global {
  var __storeDb: DatabaseSync | undefined;
}

function ensureColumn(
  db: DatabaseSync,
  table: string,
  column: string,
  definition: string
): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{
    name: string;
  }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'CLIENT' CHECK (role IN ('CLIENT', 'ADMIN')),
      city TEXT NOT NULL DEFAULT 'Porto-Novo',
      address TEXT NOT NULL DEFAULT '',
      is_wholesaler INTEGER NOT NULL DEFAULT 0,
      affiliate_code TEXT NOT NULL DEFAULT "",
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      ip_hint TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      gradient TEXT NOT NULL DEFAULT 'sky' CHECK (gradient IN ('sky', 'peach', 'mint', 'lavender', 'rose')),
      image_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      sku TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      retail_price INTEGER NOT NULL CHECK (retail_price > 0),
      wholesale_price INTEGER NOT NULL CHECK (wholesale_price > 0),
      wholesale_min_qty INTEGER NOT NULL DEFAULT 5 CHECK (wholesale_min_qty >= 2),
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      image_url TEXT NOT NULL DEFAULT '',
      gallery_json TEXT NOT NULL DEFAULT '[]',
      variants_json TEXT NOT NULL DEFAULT '[]',
      badge TEXT NOT NULL DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      origin_tag TEXT NOT NULL DEFAULT 'Import Direct Chine',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      delivery_notes TEXT NOT NULL DEFAULT '',
      fulfillment_type TEXT NOT NULL DEFAULT 'PICKUP' CHECK (fulfillment_type IN ('PICKUP', 'DELIVERY')),
      pickup_code TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT 'FEDAPAY' CHECK (payment_method IN ('FEDAPAY')),
      payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED')),
      order_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (order_status IN ('PENDING', 'CONFIRMED', 'PREPARING', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
      subtotal_fcfa INTEGER NOT NULL CHECK (subtotal_fcfa >= 0),
      delivery_fee_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee_fcfa >= 0),
      discount_fcfa INTEGER NOT NULL DEFAULT 0 CHECK (discount_fcfa >= 0),
      total_fcfa INTEGER NOT NULL CHECK (total_fcfa >= 0),
      payment_reference TEXT NOT NULL DEFAULT '',
      fedapay_tx_id TEXT NOT NULL DEFAULT '',
      payment_checkout_url TEXT NOT NULL DEFAULT '',
      promo_code TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      unit_price_fcfa INTEGER NOT NULL,
      pricing_tier TEXT NOT NULL CHECK (pricing_tier IN ('DETAIL', 'GROS')),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      variant TEXT NOT NULL DEFAULT '',
      line_total_fcfa INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      badge_text TEXT NOT NULL DEFAULT 'PROMO',
      promo_code TEXT NOT NULL DEFAULT '',
      discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 70),
      placement TEXT NOT NULL DEFAULT 'PROMO_STRIP' CHECK (placement IN ('MARQUEE', 'PROMO_STRIP')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL DEFAULT '',
      target_id TEXT NOT NULL DEFAULT '',
      details_json TEXT NOT NULL DEFAULT '{}',
      ip_hint TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS affiliate_clicks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      affiliate_code TEXT NOT NULL,
      clicks INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  ensureColumn(db, "orders", "fedapay_tx_id", "TEXT NOT NULL DEFAULT ''");
}

export function getDb(): DatabaseSync {
  if (!global.__storeDb) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const db = new DatabaseSync(DB_PATH);
    initSchema(db);
    global.__storeDb = db;
  }
  return global.__storeDb;
}

/**
 * Limitation de débit persistante en SQLite (protection anti-bruteforce et anti-spam).
 */
export function checkRateLimit(
  key: string,
  maxHits: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const db = getDb();
  const now = Date.now();
  const row = db
    .prepare("SELECT count, reset_at FROM rate_limits WHERE key = ?")
    .get(key) as { count: number; reset_at: number } | undefined;

  if (!row || row.reset_at <= now) {
    db.prepare(
      "INSERT OR REPLACE INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)"
    ).run(key, now + windowMs);
    return { allowed: true, retryAfterSec: 0 };
  }

  if (row.count >= maxHits) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((row.reset_at - now) / 1000)),
    };
  }

  db.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").run(key);
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Enregistre un événement dans le journal d'audit sécurité.
 */
export function recordAuditLog(params: {
  actorId?: number | null;
  action: string;
  targetType?: string;
  targetId?: string | number;
  details?: Record<string, unknown>;
  ipHint?: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (actor_id, action, target_type, target_id, details_json, ip_hint)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    params.actorId ?? null,
    params.action,
    params.targetType ?? "",
    params.targetId !== undefined ? String(params.targetId) : "",
    JSON.stringify(params.details ?? {}),
    params.ipHint ?? ""
  );
}

