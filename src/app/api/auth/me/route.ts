import { NextResponse } from "next/server";
import { getCurrentClient } from "@/lib/auth";
import { getDb, recordAuditLog } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  encryptSensitive,
  getClientIp,
  verifyCsrfAndOrigin,
} from "@/lib/security";
import { profileUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  ensureSeeded();
  const user = await getCurrentClient();
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }
  const user = await getCurrentClient();
  if (!user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  const { fullName, phone, city, address } = parsed.data;
  const db = getDb();
  db.prepare(
    "UPDATE users SET full_name = ?, phone = ?, city = ?, address = ? WHERE id = ?"
  ).run(
    fullName,
    encryptSensitive(phone),
    city,
    encryptSensitive(address),
    user.id
  );

  recordAuditLog({
    actorId: user.id,
    action: "CLIENT_PROFILE_UPDATED",
    targetType: "user",
    targetId: user.id,
    ipHint: getClientIp(req),
  });

  return NextResponse.json({
    user: { ...user, fullName, phone, city, address },
  });
}
