import { NextResponse } from "next/server";
import { createRoleSession, getCurrentAdmin, getCurrentClient } from "@/lib/auth";
import { checkRateLimit, getDb, recordAuditLog } from "@/lib/db";
import {
  getClientIp,
  hashPassword,
  verifyCsrfAndOrigin,
  verifyPassword,
} from "@/lib/security";
import { passwordChangeSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }

  let body: { currentPassword?: string; newPassword?: string; scope?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const scope = body?.scope === "ADMIN" ? "ADMIN" : "CLIENT";
  const user =
    scope === "ADMIN" ? await getCurrentAdmin() : await getCurrentClient();
  if (!user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`pwd:${user.id}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Trop de tentatives. Réessayez dans ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const parsed = passwordChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Mot de passe invalide." },
      { status: 400 }
    );
  }

  const db = getDb();
  const row = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(user.id) as { password_hash: string } | undefined;

  if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    return NextResponse.json(
      { error: "Mot de passe actuel incorrect." },
      { status: 401 }
    );
  }

  const newHash = hashPassword(parsed.data.newPassword);
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
    newHash,
    user.id
  );
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
  await createRoleSession(user.id, scope, ip, req);

  recordAuditLog({
    actorId: user.id,
    action: `${scope}_PASSWORD_CHANGED`,
    targetType: "user",
    targetId: user.id,
    ipHint: ip,
  });

  return NextResponse.json({ ok: true });
}
