import { NextResponse } from "next/server";
import { checkRateLimit, getDb, recordAuditLog } from "@/lib/db";
import { createRoleSession } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import {
  encryptSensitive,
  getClientIp,
  hashPassword,
  verifyCsrfAndOrigin,
} from "@/lib/security";
import { registerSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }

  ensureSeeded();
  const ip = getClientIp(req);
  const limit = checkRateLimit(`register:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Trop de tentatives. Réessayez dans ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  const { fullName, email, phone, password, city, address } = parsed.data;
  const db = getDb();

  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(email) as { id: number } | undefined;
  if (existing) {
    return NextResponse.json(
      { error: "Un compte existe déjà avec cet e-mail." },
      { status: 409 }
    );
  }

  const passwordHash = hashPassword(password);
  const result = db
    .prepare(
      `INSERT INTO users (full_name, email, phone, password_hash, role, city, address, is_wholesaler)
       VALUES (?, ?, ?, ?, 'CLIENT', ?, ?, 0)`
    )
    .run(
      fullName,
      email,
      encryptSensitive(phone),
      passwordHash,
      city,
      encryptSensitive(address)
    );

  const userId = Number(result.lastInsertRowid);
  await createRoleSession(userId, "CLIENT", ip, req);

  recordAuditLog({
    actorId: userId,
    action: "CLIENT_REGISTERED",
    targetType: "user",
    targetId: userId,
    details: { city },
    ipHint: ip,
  });

  return NextResponse.json(
    {
      user: {
        id: userId,
        fullName,
        email,
        phone,
        role: "CLIENT",
        city,
        address,
      },
    },
    { status: 201 }
  );
}
