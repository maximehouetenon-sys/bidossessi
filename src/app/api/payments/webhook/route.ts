import { NextResponse } from "next/server";
import { getDb, recordAuditLog } from "@/lib/db";
import { getClientIp, verifyFedaPayWebhookSignature } from "@/lib/security";

export const runtime = "nodejs";

/**
 * Webhook officiel FedaPay.
 * Vérifie strictement X-FEDAPAY-SIGNATURE (t=timestamp,s=hmac_sha256) avant toute validation.
 */
export async function POST(req: Request) {
  const secret = process.env.FEDAPAY_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: "Secret webhook FedaPay non configuré côté serveur." },
      { status: 503 }
    );
  }

  const signature = req.headers.get("x-fedapay-signature") ?? "";
  const rawBody = await req.text();

  if (!verifyFedaPayWebhookSignature(rawBody, signature, secret)) {
    recordAuditLog({
      action: "FEDAPAY_WEBHOOK_INVALID_SIGNATURE",
      ipHint: getClientIp(req),
    });
    return NextResponse.json({ error: "Signature FedaPay invalide." }, { status: 401 });
  }

  let event: {
    name?: string;
    entity?: {
      id?: number | string;
      amount?: number;
      status?: string;
      custom_metadata?: { order_number?: string };
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Payload JSON invalide." }, { status: 400 });
  }

  const entity = event.entity;
  const orderNumber = entity?.custom_metadata?.order_number;
  const txId = entity?.id ? String(entity.id) : "";

  const db = getDb();
  const order = (
    orderNumber
      ? db
          .prepare(
            "SELECT id, order_number, total_fcfa, payment_status FROM orders WHERE order_number = ?"
          )
          .get(orderNumber)
      : txId
      ? db
          .prepare(
            "SELECT id, order_number, total_fcfa, payment_status FROM orders WHERE fedapay_tx_id = ?"
          )
          .get(txId)
      : undefined
  ) as
    | { id: number; order_number: string; total_fcfa: number; payment_status: string }
    | undefined;

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  }

  if (typeof entity?.amount === "number" && entity.amount !== order.total_fcfa) {
    recordAuditLog({
      action: "FEDAPAY_AMOUNT_MISMATCH",
      targetType: "order",
      targetId: order.order_number,
      details: { expected: order.total_fcfa, received: entity.amount },
      ipHint: getClientIp(req),
    });
    return NextResponse.json({ error: "Montant incohérent." }, { status: 400 });
  }

  if (
    event.name === "transaction.approved" ||
    entity?.status === "approved"
  ) {
    db.prepare(
      `UPDATE orders
       SET payment_status = 'PAID',
           order_status = CASE WHEN order_status = 'PENDING' THEN 'CONFIRMED' ELSE order_status END,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(order.id);
  } else if (
    event.name === "transaction.declined" ||
    event.name === "transaction.canceled" ||
    entity?.status === "declined" ||
    entity?.status === "canceled"
  ) {
    db.prepare(
      "UPDATE orders SET payment_status = 'FAILED', updated_at = datetime('now') WHERE id = ?"
    ).run(order.id);
  }

  recordAuditLog({
    action: "FEDAPAY_WEBHOOK_PROCESSED",
    targetType: "order",
    targetId: order.order_number,
    details: { event: event.name ?? entity?.status },
    ipHint: getClientIp(req),
  });

  return NextResponse.json({ received: true });
}
