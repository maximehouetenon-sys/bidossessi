import { NextResponse } from "next/server";
import { createRoleSession, getCurrentAdmin, getCurrentClient } from "@/lib/auth";
import { getDb, recordAuditLog } from "@/lib/db";
import { getClientIp, verifyCsrfAndOrigin } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }

  let scope: "CLIENT" | "ADMIN" = "CLIENT";
  try {
    const body = (await req.json()) as { scope?: string };
    if (body?.scope === "ADMIN") scope = "ADMIN";
  } catch {
    // default CLIENT
  }

  const user =
    scope === "ADMIN" ? await getCurrentAdmin() : await getCurrentClient();
  if (!user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
  const ip = getClientIp(req);
  await createRoleSession(user.id, scope, ip, req);

  recordAuditLog({
    actorId: user.id,
    action: `${scope}_ALL_SESSIONS_REVOKED`,
    targetType: "user",
    targetId: user.id,
    ipHint: ip,
  });

  return NextResponse.json({ ok: true });
}
