import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb, recordAuditLog } from "@/lib/db";
import { getClientIp, slugify, verifyCsrfAndOrigin } from "@/lib/security";
import { categoryInputSchema } from "@/lib/validation";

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

  const parsed = categoryInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = getDb();
  const slug = `${slugify(d.name) || "cat"}-${Date.now().toString(36).slice(-3)}`;

  const res = db
    .prepare(
      `INSERT INTO categories (name, slug, description, gradient, image_url, sort_order)
       VALUES (?, ?, ?, ?, ?, 10)`
    )
    .run(d.name, slug, d.description, d.gradient, d.imageUrl);

  const id = Number(res.lastInsertRowid);
  recordAuditLog({
    actorId: user.id,
    action: "CATEGORY_CREATED",
    targetType: "category",
    targetId: id,
    details: { name: d.name },
    ipHint: getClientIp(req),
  });

  return NextResponse.json({ id, slug }, { status: 201 });
}

export async function DELETE(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }
  const user = await getCurrentAdmin();
  if (!user) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const url = new URL(req.url);
  const id = Number(url.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "ID invalide." }, { status: 400 });
  }

  const db = getDb();
  const prodCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM products WHERE category_id = ?").get(id) as {
      cnt: number;
    }
  ).cnt;

  if (prodCount > 0) {
    return NextResponse.json(
      { error: "Impossible de supprimer une catégorie contenant encore des produits." },
      { status: 409 }
    );
  }

  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
  recordAuditLog({
    actorId: user.id,
    action: "CATEGORY_DELETED",
    targetType: "category",
    targetId: id,
    ipHint: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
