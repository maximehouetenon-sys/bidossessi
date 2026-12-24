import { cookies } from "next/headers";
import { getDb } from "./db";
import {
  decryptSensitive,
  generateSecureToken,
  hashToken,
  isHttpsRequest,
} from "./security";

export const CLIENT_COOKIE_NAME = "sb_client_session";
export const ADMIN_COOKIE_NAME = "sb_admin_session";
const CLIENT_SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const ADMIN_SESSION_MS = 8 * 60 * 60 * 1000; // 8 heures max pour l'Admin

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: "CLIENT" | "ADMIN";
  city: string;
  address: string;
}

export async function createRoleSession(
  userId: number,
  role: "CLIENT" | "ADMIN",
  ipHint: string,
  req: Request
): Promise<void> {
  const db = getDb();
  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const durationMs = role === "ADMIN" ? ADMIN_SESSION_MS : CLIENT_SESSION_MS;
  const expiresAt = new Date(Date.now() + durationMs).toISOString();
  const cookieName = role === "ADMIN" ? ADMIN_COOKIE_NAME : CLIENT_COOKIE_NAME;

  db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();
  db.prepare(
    "INSERT INTO sessions (id, user_id, expires_at, ip_hint) VALUES (?, ?, ?, ?)"
  ).run(tokenHash, userId, expiresAt, ipHint);

  const cookieStore = await cookies();
  cookieStore.set(cookieName, rawToken, {
    httpOnly: true,
    sameSite: role === "ADMIN" ? "strict" : "lax",
    path: "/",
    secure: isHttpsRequest(req),
    maxAge: Math.floor(durationMs / 1000),
  });
}

export async function destroyRoleSession(role: "CLIENT" | "ADMIN"): Promise<void> {
  const cookieName = role === "ADMIN" ? ADMIN_COOKIE_NAME : CLIENT_COOKIE_NAME;
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(cookieName)?.value;
  if (rawToken) {
    const db = getDb();
    db.prepare("DELETE FROM sessions WHERE id = ?").run(hashToken(rawToken));
  }
  cookieStore.delete(cookieName);
}

async function resolveSessionForRole(
  expectedRole: "CLIENT" | "ADMIN"
): Promise<AuthUser | null> {
  const cookieName =
    expectedRole === "ADMIN" ? ADMIN_COOKIE_NAME : CLIENT_COOKIE_NAME;
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(cookieName)?.value;
  if (!rawToken) return null;

  const db = getDb();
  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.city, u.address, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND u.role = ?`
    )
    .get(tokenHash, expectedRole) as
    | {
        id: number;
        full_name: string;
        email: string;
        phone: string;
        role: "CLIENT" | "ADMIN";
        city: string;
        address: string;
        expires_at: string;
      }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(tokenHash);
    return null;
  }

  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: decryptSensitive(row.phone),
    role: row.role,
    city: row.city,
    address: decryptSensitive(row.address),
  };
}

export async function getCurrentClient(): Promise<AuthUser | null> {
  return resolveSessionForRole("CLIENT");
}

export async function getCurrentAdmin(): Promise<AuthUser | null> {
  return resolveSessionForRole("ADMIN");
}
