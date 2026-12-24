import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb, recordAuditLog } from "@/lib/db";
import { getClientIp, verifyCsrfAndOrigin } from "@/lib/security";
import { productInputSchema } from "@/lib/validation";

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
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "ID produit invalide." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = getDb();
  const gallery = d.gallery.length > 0 ? d.gallery : [d.imageUrl];

  const res = db
    .prepare(
      `UPDATE products SET
        category_id = COALESCE(?, category_id),
        name = ?,
        description = ?,
        retail_price = ?,
        wholesale_price = ?,
        wholesale_min_qty = ?,
        stock = ?,
        image_url = ?,
        gallery_json = ?,
        variants_json = ?,
        badge = ?,
        is_featured = ?,
        is_active = ?,
        origin_tag = ?,
        updated_at = datetime('now')
       WHERE id = ?`
    )
    .run(
      d.categoryId ?? null,
      d.name,
      d.description,
      d.retailPrice,
      d.wholesalePrice ?? d.retailPrice,
      d.wholesaleMinQty ?? 5,
      d.stock,
      d.imageUrl,
      JSON.stringify(gallery),
      JSON.stringify(d.variants),
      d.badge,
      d.isFeatured ? 1 : 0,
      d.isActive ? 1 : 0,
      d.originTag,
      productId
    );

  if (res.changes === 0) {
    return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
  }

  recordAuditLog({
    actorId: user.id,
    action: "PRODUCT_UPDATED",
    targetType: "product",
    targetId: productId,
    details: { name: d.name, stock: d.stock },
    ipHint: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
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
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "ID produit invalide." }, { status: 400 });
  }

  const db = getDb();
  const hasOrders = db
    .prepare("SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1")
    .get(productId);

  if (hasOrders) {
    db.prepare(
      "UPDATE products SET is_active = 0, updated_at = datetime('now') WHERE id = ?"
    ).run(productId);
  } else {
    db.prepare("DELETE FROM products WHERE id = ?").run(productId);
  }

  recordAuditLog({
    actorId: user.id,
    action: hasOrders ? "PRODUCT_ARCHIVED" : "PRODUCT_DELETED",
    targetType: "product",
    targetId: productId,
    ipHint: getClientIp(req),
  });

  return NextResponse.json({ ok: true, archived: Boolean(hasOrders) });
}
