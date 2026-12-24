import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb, recordAuditLog } from "@/lib/db";
import { getClientIp, verifyCsrfAndOrigin } from "@/lib/security";
import { campaignInputSchema } from "@/lib/validation";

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

  const parsed = campaignInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = getDb();
  const res = db
    .prepare(
      `INSERT INTO campaigns (title, message, badge_text, promo_code, discount_percent, placement, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.title,
      d.message,
      d.badgeText,
      d.promoCode,
      d.discountPercent,
      d.placement,
      d.isActive ? 1 : 0
    );

  const id = Number(res.lastInsertRowid);
  recordAuditLog({
    actorId: user.id,
    action: "CAMPAIGN_CREATED",
    targetType: "campaign",
    targetId: id,
    details: { title: d.title, promoCode: d.promoCode },
    ipHint: getClientIp(req),
  });

  return NextResponse.json({ id }, { status: 201 });
}

export async function PATCH(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }
  const user = await getCurrentAdmin();
  if (!user) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  let body: { id?: number; isActive?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "ID invalide." }, { status: 400 });
  }

  const db = getDb();
  db.prepare("UPDATE campaigns SET is_active = ? WHERE id = ?").run(
    body.isActive ? 1 : 0,
    id
  );

  recordAuditLog({
    actorId: user.id,
    action: "CAMPAIGN_TOGGLED",
    targetType: "campaign",
    targetId: id,
    details: { isActive: Boolean(body.isActive) },
    ipHint: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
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
  db.prepare("DELETE FROM campaigns WHERE id = ?").run(id);
  recordAuditLog({
    actorId: user.id,
    action: "CAMPAIGN_DELETED",
    targetType: "campaign",
    targetId: id,
    ipHint: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
