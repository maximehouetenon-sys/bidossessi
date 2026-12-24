import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb, recordAuditLog } from "@/lib/db";
import { getClientIp, verifyCsrfAndOrigin } from "@/lib/security";
import { storeSettingsSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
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

  const parsed = storeSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Paramètres invalides." },
      { status: 400 }
    );
  }

  const db = getDb();
  const upsert = db.prepare(
    "INSERT OR REPLACE INTO store_settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(parsed.data)) {
    upsert.run(k, String(v));
  }

  recordAuditLog({
    actorId: user.id,
    action: "STORE_SETTINGS_UPDATED",
    targetType: "settings",
    ipHint: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
