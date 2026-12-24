import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb, recordAuditLog } from "@/lib/db";
import { getClientIp, verifyCsrfAndOrigin } from "@/lib/security";
import { orderAdminUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }
  const user = await getCurrentAdmin();
  if (!user) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const { id } = await context.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "ID commande invalide." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const parsed = orderAdminUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db
      .prepare("SELECT order_status, payment_status, order_number FROM orders WHERE id = ?")
      .get(orderId) as
      | { order_status: string; payment_status: string; order_number: string }
      | undefined;

    if (!existing) {
      db.exec("ROLLBACK");
      return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    }

    const nextOrderStatus = parsed.data.orderStatus ?? existing.order_status;
    const nextPaymentStatus = parsed.data.paymentStatus ?? existing.payment_status;

    if (existing.order_status !== "CANCELLED" && nextOrderStatus === "CANCELLED") {
      const items = db
        .prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?")
        .all(orderId) as Array<{ product_id: number | null; quantity: number }>;
      const restore = db.prepare(
        "UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?"
      );
      for (const item of items) {
        if (item.product_id) {
          restore.run(item.quantity, item.product_id);
        }
      }
    }

    db.prepare(
      `UPDATE orders
       SET order_status = ?, payment_status = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(nextOrderStatus, nextPaymentStatus, orderId);

    db.exec("COMMIT");

    recordAuditLog({
      actorId: user.id,
      action: "ORDER_UPDATED_BY_ADMIN",
      targetType: "order",
      targetId: existing.order_number,
      details: { orderStatus: nextOrderStatus, paymentStatus: nextPaymentStatus },
      ipHint: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    console.error(err);
    return NextResponse.json({ error: "Erreur mise à jour commande." }, { status: 500 });
  }
}
