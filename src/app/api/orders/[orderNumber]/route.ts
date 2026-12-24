import { NextResponse } from "next/server";
import { getCurrentClient } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded, getStoreSettings } from "@/lib/seed";
import { decryptSensitive } from "@/lib/security";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ orderNumber: string }> }
) {
  ensureSeeded();
  const user = await getCurrentClient();
  if (!user) {
    return NextResponse.json({ error: "Connexion client requise." }, { status: 401 });
  }

  const { orderNumber } = await context.params;
  const db = getDb();
  const order = db
    .prepare(
      `SELECT id, order_number, user_id, customer_name, customer_phone, city, address,
              fulfillment_type, pickup_code, payment_method, payment_status, order_status,
              subtotal_fcfa, delivery_fee_fcfa, discount_fcfa, total_fcfa,
              payment_reference, fedapay_tx_id, payment_checkout_url, promo_code, created_at
       FROM orders WHERE order_number = ? AND user_id = ?`
    )
    .get(orderNumber, user.id) as Record<string, unknown> | undefined;

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  }

  const items = db
    .prepare(
      `SELECT id, product_name, unit_price_fcfa, quantity, variant, line_total_fcfa
       FROM order_items WHERE order_id = ?`
    )
    .all(order.id as number);

  const settings = getStoreSettings();

  return NextResponse.json({
    order: {
      orderNumber: order.order_number,
      customerName: order.customer_name,
      customerPhone: decryptSensitive(String(order.customer_phone ?? "")),
      city: order.city,
      address: decryptSensitive(String(order.address ?? "")),
      fulfillmentType: order.fulfillment_type,
      pickupCode: order.pickup_code,
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      orderStatus: order.order_status,
      subtotalFcfa: order.subtotal_fcfa,
      deliveryFeeFcfa: order.delivery_fee_fcfa,
      discountFcfa: order.discount_fcfa,
      totalFcfa: order.total_fcfa,
      paymentReference: order.payment_reference,
      fedapayTxId: order.fedapay_tx_id,
      paymentCheckoutUrl: order.payment_checkout_url,
      promoCode: order.promo_code,
      createdAt: order.created_at,
      items,
    },
    store: {
      storeName: settings.storeName,
      whatsappNumber: settings.whatsappNumber,
      addressCotonou: settings.addressCotonou,
    },
  });
}
