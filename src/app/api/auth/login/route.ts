import { NextResponse } from "next/server";
import { checkRateLimit, getDb, recordAuditLog } from "@/lib/db";
import { createRoleSession } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import {
  decryptSensitive,
  getClientIp,
  verifyCsrfAndOrigin,
  verifyPassword,
} from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }

  ensureSeeded();
  const ip = getClientIp(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Identifiants invalides." },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;
  const limit = checkRateLimit(`client-login:${ip}:${email}`, 6, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Compte temporairement verrouillé par sécurité. Réessayez dans ${limit.retryAfterSec}s.`,
      },
      { status: 429 }
    );
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, full_name, email, phone, password_hash, role, city, address
       FROM users WHERE email = ? AND role = 'CLIENT'`
    )
    .get(email) as
    | {
        id: number;
        full_name: string;
        email: string;
        phone: string;
        password_hash: string;
        role: "CLIENT";
        city: string;
        address: string;
      }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    recordAuditLog({
      action: "CLIENT_LOGIN_FAILED",
      targetType: "user",
      details: { email },
      ipHint: ip,
    });
    return NextResponse.json(
      { error: "E-mail ou mot de passe incorrect." },
      { status: 401 }
    );
  }

  await createRoleSession(row.id, "CLIENT", ip, req);

  recordAuditLog({
    actorId: row.id,
    action: "CLIENT_LOGIN_SUCCESS",
    targetType: "user",
    targetId: row.id,
    ipHint: ip,
  });

  return NextResponse.json({
    user: {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      phone: decryptSensitive(row.phone),
      role: row.role,
      city: row.city,
      address: decryptSensitive(row.address),
    },
  });
}
