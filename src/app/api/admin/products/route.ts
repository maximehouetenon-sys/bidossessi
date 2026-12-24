import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb, recordAuditLog } from "@/lib/db";
import { getClientIp, slugify, verifyCsrfAndOrigin } from "@/lib/security";
import { productInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }
  const user = await getCurrentAdmin();
  if (!user) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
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
      { error: parsed.error.issues[0]?.message ?? "Données produit invalides." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = getDb();

  db.exec("BEGIN IMMEDIATE");
  try {
    let categoryId = d.categoryId;
    if (!categoryId && d.newCategoryName) {
      const catSlugBase = slugify(d.newCategoryName) || "categorie";
      const existingCat = db
        .prepare("SELECT id FROM categories WHERE slug = ?")
        .get(catSlugBase) as { id: number } | undefined;

      if (existingCat) {
        categoryId = existingCat.id;
      } else {
        const catRes = db
          .prepare(
            `INSERT INTO categories (name, slug, description, gradient, image_url, sort_order)
             VALUES (?, ?, '', ?, ?, 99)`
          )
          .run(
            d.newCategoryName,
            `${catSlugBase}-${Date.now().toString(36).slice(-3)}`,
            d.newCategoryGradient ?? "sky",
            d.imageUrl
          );
        categoryId = Number(catRes.lastInsertRowid);
      }
    }

    if (!categoryId) {
      db.exec("ROLLBACK");
      return NextResponse.json({ error: "Catégorie invalide." }, { status: 400 });
    }

    const baseSlug = slugify(d.name) || "produit";
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const sku =
      d.sku && d.sku.length >= 2
        ? d.sku.toUpperCase()
        : `BDS-${Date.now().toString(36).toUpperCase().slice(-6)}`;

    const gallery = d.gallery.length > 0 ? d.gallery : [d.imageUrl];

    const res = db
      .prepare(
        `INSERT INTO products (
          category_id, name, slug, sku, description,
          retail_price, wholesale_price, wholesale_min_qty, stock,
          image_url, gallery_json, variants_json, badge, is_featured, is_active, origin_tag
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        categoryId,
        d.name,
        uniqueSlug,
        sku,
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
        d.originTag
      );

    const productId = Number(res.lastInsertRowid);
    db.exec("COMMIT");

    recordAuditLog({
      actorId: user.id,
      action: "PRODUCT_CREATED",
      targetType: "product",
      targetId: productId,
      details: { name: d.name, retailPrice: d.retailPrice },
      ipHint: getClientIp(req),
    });

    return NextResponse.json({ id: productId }, { status: 201 });
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    console.error("Create product error:", err);
    return NextResponse.json(
      { error: "Impossible de créer le produit (SKU ou données en conflit)." },
      { status: 400 }
    );
  }
}
