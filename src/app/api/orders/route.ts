import { NextRequest, NextResponse } from "next/server";
import { getCurrentClient } from "@/lib/auth";
import { checkRateLimit, getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded, getStoreSettings } from "@/lib/seed";
import {
  decryptSensitive,
  encryptSensitive,
  generateOrderNumber,
  generatePickupCode,
  getClientIp,
  verifyCsrfAndOrigin,
} from "@/lib/security";
import { checkoutSchema } from "@/lib/validation";

export const runtime = "nodejs";

async function initiateFedaPayCheckout(params: {
  orderNumber: string;
  amountFcfa: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  callbackUrl: string;
}): Promise<{ txId: string; url: string } | null> {
  const apiKey = process.env.FEDAPAY_SECRET_KEY?.trim();
  if (!apiKey) return null;

  const isLive = process.env.FEDAPAY_ENV === "live";
  const apiBase = isLive
    ? "https://api.fedapay.com/v1"
    : "https://sandbox-api.fedapay.com/v1";

  try {
    const parts = params.customerName.trim().split(/\s+/);
    const firstname = parts[0] || "Client";
    const lastname = parts.slice(1).join(" ") || "BIDOSSESSI";

    const txRes = await fetch(`${apiBase}/transactions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        description: `Commande ${params.orderNumber} - BIDOSSESSI`,
        amount: params.amountFcfa,
        currency: { iso: "XOF" },
        callback_url: params.callbackUrl,
        custom_metadata: {
          order_number: params.orderNumber,
        },
        customer: {
          firstname,
          lastname,
          email: params.customerEmail,
          phone_number: {
            number: params.customerPhone.replace(/\s+/g, ""),
            country: "bj",
          },
        },
      }),
    });

    if (!txRes.ok) return null;
    const txJson = (await txRes.json()) as Record<string, unknown>;
    const v1Tx =
      (txJson["v1/transaction"] as Record<string, unknown> | undefined) ?? txJson;
    const txId = v1Tx?.id;
    if (!txId) return null;

    const tokRes = await fetch(`${apiBase}/transactions/${txId}/token`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
    });
    if (!tokRes.ok) return null;
    const tokJson = (await tokRes.json()) as { url?: string };
    if (typeof tokJson.url !== "string" || !tokJson.url.startsWith("https://")) {
      return null;
    }
    return { txId: String(txId), url: tokJson.url };
  } catch {
    return null;
  }
}

export async function GET() {
  ensureSeeded();
  const user = await getCurrentClient();
  if (!user) {
    return NextResponse.json({ error: "Connexion client requise." }, { status: 401 });
  }

  const db = getDb();
  const orders = db
    .prepare(
      `SELECT id, order_number, customer_name, customer_phone, city, address,
              delivery_notes, fulfillment_type, pickup_code,
              payment_method, payment_status, order_status,
              subtotal_fcfa, delivery_fee_fcfa, discount_fcfa, total_fcfa,
              payment_reference, fedapay_tx_id, payment_checkout_url, promo_code, created_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC`
    )
    .all(user.id) as Array<Record<string, unknown>>;

  const getItems = db.prepare(
    `SELECT id, product_id, product_name, unit_price_fcfa, pricing_tier, quantity, variant, line_total_fcfa
     FROM order_items WHERE order_id = ?`
  );

  const enriched = orders.map((o) => ({
    ...o,
    customer_phone: decryptSensitive(String(o.customer_phone ?? "")),
    address: decryptSensitive(String(o.address ?? "")),
    items: getItems.all(o.id as number),
  }));

  return NextResponse.json({ orders: enriched });
}

export async function POST(req: NextRequest) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }

  ensureSeeded();
  const user = await getCurrentClient();
  if (!user) {
    return NextResponse.json(
      { error: "Veuillez vous connecter à votre Espace Client pour commander." },
      { status: 401 }
    );
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`order:${user.id}:${ip}`, 15, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Trop de commandes rapprochées. Réessayez dans ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  // Vérification obligatoire que la passerelle FedaPay est configurée côté serveur
  if (!process.env.FEDAPAY_SECRET_KEY?.trim()) {
    return NextResponse.json(
      {
        error:
          "La passerelle FedaPay n'est pas encore activée sur le serveur (FEDAPAY_SECRET_KEY manquant dans .env.local). Contactez l'entreprise.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données de commande invalides." },
      { status: 400 }
    );
  }

  const settings = getStoreSettings();
  const db = getDb();
  const data = parsed.data;

  const qtyByProduct = new Map<number, number>();
  for (const item of data.items) {
    qtyByProduct.set(
      item.productId,
      (qtyByProduct.get(item.productId) ?? 0) + item.quantity
    );
  }

  const orderNumber = generateOrderNumber();
  const paymentReference = `FDP-${orderNumber}`;
  const pickupCode = data.fulfillmentType === "PICKUP" ? generatePickupCode() : "";

  let subtotal = 0;
  let discountFcfa = 0;
  let deliveryFee = 0;
  let totalFcfa = 0;
  let appliedPromo = "";
  let orderId = 0;
  let preparedItems: Array<{
    productId: number;
    productName: string;
    unitPrice: number;
    pricingTier: "DETAIL";
    quantity: number;
    variant: string;
    lineTotal: number;
  }> = [];

  db.exec("BEGIN IMMEDIATE");
  try {
    const productStmt = db.prepare(
      `SELECT id, name, retail_price, stock, is_active
       FROM products WHERE id = ?`
    );

    const productCache = new Map<
      number,
      { id: number; name: string; retail_price: number; stock: number; is_active: number }
    >();

    for (const [productId, totalQty] of qtyByProduct.entries()) {
      const prod = productStmt.get(productId) as
        | {
            id: number;
            name: string;
            retail_price: number;
            stock: number;
            is_active: number;
          }
        | undefined;

      if (!prod || prod.is_active !== 1) {
        db.exec("ROLLBACK");
        return NextResponse.json(
          { error: "Un article sélectionné n'est plus disponible." },
          { status: 400 }
        );
      }

      if (prod.stock < totalQty) {
        db.exec("ROLLBACK");
        return NextResponse.json(
          {
            error: `Stock insuffisant pour "${prod.name}" (disponible : ${prod.stock}).`,
          },
          { status: 409 }
        );
      }
      productCache.set(productId, prod);
    }

    preparedItems = data.items.map((item) => {
      const prod = productCache.get(item.productId)!;
      const unitPrice = prod.retail_price;
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      return {
        productId: prod.id,
        productName: prod.name,
        unitPrice,
        pricingTier: "DETAIL" as const,
        quantity: item.quantity,
        variant: item.variant,
        lineTotal,
      };
    });

    const cleanPromo = data.promoCode.trim().toUpperCase();
    if (cleanPromo) {
      const camp = db
        .prepare(
          `SELECT promo_code, discount_percent FROM campaigns
           WHERE promo_code = ? AND is_active = 1 AND discount_percent > 0 LIMIT 1`
        )
        .get(cleanPromo) as
        | { promo_code: string; discount_percent: number }
        | undefined;
      if (camp) {
        discountFcfa = Math.round((subtotal * camp.discount_percent) / 100);
        appliedPromo = camp.promo_code;
      }
    }

    const netSubtotal = Math.max(0, subtotal - discountFcfa);

    if (data.fulfillmentType === "PICKUP") {
      deliveryFee = 0;
    } else {
      const cityNorm = data.city.toLowerCase();
      const isLocalPortoNovo =
        cityNorm === "porto-novo" || cityNorm === "sèmè-podji";
      const baseDelivery = isLocalPortoNovo
        ? settings.cotonouDeliveryFee
        : settings.otherCitiesDeliveryFee;
      deliveryFee =
        settings.freeDeliveryThreshold > 0 &&
        netSubtotal >= settings.freeDeliveryThreshold
          ? 0
          : baseDelivery;
    }

    totalFcfa = netSubtotal + deliveryFee;

    const decrementStmt = db.prepare(
      "UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ? AND stock >= ?"
    );
    for (const [productId, totalQty] of qtyByProduct.entries()) {
      const res = decrementStmt.run(totalQty, productId, totalQty);
      if (res.changes !== 1) {
        db.exec("ROLLBACK");
        return NextResponse.json(
          { error: "Conflit de stock lors de la validation." },
          { status: 409 }
        );
      }
    }

    const finalCity =
      data.fulfillmentType === "PICKUP" ? "Porto-Novo" : data.city;
    const finalAddress =
      data.fulfillmentType === "PICKUP"
        ? "Retrait boutique BIDOSSESSI — Quartier Hounsa, Porto-Novo"
        : data.address;

    const orderRes = db
      .prepare(
        `INSERT INTO orders (
          order_number, user_id, customer_name, customer_phone, city, address,
          delivery_notes, fulfillment_type, pickup_code,
          payment_method, payment_status, order_status,
          subtotal_fcfa, delivery_fee_fcfa, discount_fcfa, total_fcfa,
          payment_reference, promo_code, affiliate_code
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'FEDAPAY', 'PENDING', 'PENDING', ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        orderNumber,
        user.id,
        data.customerName,
        encryptSensitive(data.customerPhone),
        finalCity,
        encryptSensitive(finalAddress),
        data.deliveryNotes,
        data.fulfillmentType,
        pickupCode,
        subtotal,
        deliveryFee,
        discountFcfa,
        totalFcfa,
        paymentReference,
        appliedPromo,
        req.cookies.get("bds_affiliate")?.value || ""
      );

    orderId = Number(orderRes.lastInsertRowid);
    const insertItem = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, product_name, unit_price_fcfa, pricing_tier, quantity, variant, line_total_fcfa
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const item of preparedItems) {
      insertItem.run(
        orderId,
        item.productId,
        item.productName,
        item.unitPrice,
        item.pricingTier,
        item.quantity,
        item.variant,
        item.lineTotal
      );
    }

    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    console.error("Order error:", err);
    return NextResponse.json(
      { error: "Erreur serveur lors de l'enregistrement de la commande." },
      { status: 500 }
    );
  }

  // Création de la transaction FedaPay côté serveur uniquement
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const origin = req.headers.get("origin") || `${proto}://${host}`;
  const callbackUrl = `${origin}/paiement/${orderNumber}`;

  const fedapay = await initiateFedaPayCheckout({
    orderNumber,
    amountFcfa: totalFcfa,
    customerName: data.customerName,
    customerEmail: user.email,
    customerPhone: data.customerPhone,
    callbackUrl,
  });

  if (!fedapay) {
    // Annuler la commande et restituer le stock si FedaPay refuse la création
    db.exec("BEGIN IMMEDIATE");
    try {
      const restore = db.prepare(
        "UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?"
      );
      for (const item of preparedItems) {
        restore.run(item.quantity, item.productId);
      }
      db.prepare("DELETE FROM orders WHERE id = ?").run(orderId);
      db.exec("COMMIT");
    } catch {
      try {
        db.exec("ROLLBACK");
      } catch {
        // ignore
      }
    }
    return NextResponse.json(
      {
        error:
          "Impossible d'initialiser la transaction FedaPay. Vérifiez votre clé API FedaPay sur le serveur.",
      },
      { status: 502 }
    );
  }

  db.prepare(
    "UPDATE orders SET fedapay_tx_id = ?, payment_checkout_url = ? WHERE id = ?"
  ).run(fedapay.txId, fedapay.url, orderId);

  recordAuditLog({
    actorId: user.id,
    action: "FEDAPAY_ORDER_INITIATED",
    targetType: "order",
    targetId: orderNumber,
    details: {
      totalFcfa,
      fulfillmentType: data.fulfillmentType,
      fedapayTxId: fedapay.txId,
    },
    ipHint: ip,
  });

  return NextResponse.json(
    {
      order: {
        id: orderId,
        orderNumber,
        pickupCode,
        fulfillmentType: data.fulfillmentType,
        paymentMethod: "FEDAPAY",
        paymentStatus: "PENDING",
        totalFcfa,
        paymentRedirectUrl: fedapay.url,
      },
    },
    { status: 201 }
  );
}
