import { NextResponse } from "next/server";
import { checkRateLimit, getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getClientIp, verifyCsrfAndOrigin } from "@/lib/security";
import { newsletterSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }
  ensureSeeded();
  const ip = getClientIp(req);
  const limit = checkRateLimit(`newsletter:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Trop de demandes." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "E-mail invalide." },
      { status: 400 }
    );
  }

  const db = getDb();
  db.prepare("INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)").run(
    parsed.data.email
  );
  return NextResponse.json({ ok: true });
}
