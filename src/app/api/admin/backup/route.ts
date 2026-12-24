import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb, recordAuditLog } from "@/lib/db";
import { decryptSensitive, getClientIp } from "@/lib/security";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await getCurrentAdmin();
  if (!user) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const db = getDb();
  const rawOrders = db.prepare("SELECT * FROM orders").all() as Array<
    Record<string, unknown>
  >;
  const orders = rawOrders.map((o) => ({
    ...o,
    customer_phone: decryptSensitive(String(o.customer_phone ?? "")),
    address: decryptSensitive(String(o.address ?? "")),
  }));

  const snapshot = {
    exportedAt: new Date().toISOString(),
    categories: db.prepare("SELECT * FROM categories").all(),
    products: db.prepare("SELECT * FROM products").all(),
    campaigns: db.prepare("SELECT * FROM campaigns").all(),
    orders,
    orderItems: db.prepare("SELECT * FROM order_items").all(),
    settings: db.prepare("SELECT * FROM store_settings").all(),
  };

  recordAuditLog({
    actorId: user.id,
    action: "DATABASE_BACKUP_EXPORTED",
    targetType: "database",
    ipHint: getClientIp(req),
  });

  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="bidossessi-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}
