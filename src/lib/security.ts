import crypto from "node:crypto";
import { cookies } from "next/headers";

const SCRYPT_KEYLEN = 64;
export const CSRF_COOKIE_NAME = "sb_csrf";

/**
 * Hache un mot de passe avec scrypt et un sel aléatoire unique de 16 octets.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

/**
 * Vérifie un mot de passe en temps constant (protection contre les attaques temporelles).
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;

  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length, {
    N: 16384,
    r: 8,
    p: 1,
  });
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

/**
 * Génère un jeton aléatoire cryptographiquement sûr (256 bits).
 */
export function generateSecureToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Calcule le condensat SHA-256 d'un jeton pour ne jamais stocker le jeton brut en base.
 */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Chiffrement symétrique authentifié AES-256-GCM pour protéger les données sensibles en BDD.
 */
function getEncryptionKey(): Buffer {
  const hex = process.env.DATA_ENCRYPTION_KEY?.trim();
  if (hex && /^[0-9a-fA-F]{64}$/.test(hex)) {
    return Buffer.from(hex, "hex");
  }
  // Fallback déterministe dérivé côté serveur si la variable d'env n'est pas encore définie
  return crypto.createHash("sha256").update(process.cwd() + ":bidossessi-local").digest();
}

export function encryptSensitive(plaintext: string): string {
  if (!plaintext) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `enc:${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptSensitive(value: string): string {
  if (!value || !value.startsWith("enc:")) return value;
  try {
    const payload = value.slice(4);
    const [ivB64, tagB64, dataB64] = payload.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return "";
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

/**
 * Supprime toute balise HTML ou caractère de contrôle (défense en profondeur anti-XSS).
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

/**
 * Vérifie Sec-Fetch-Site, Origin/Referer ET le jeton CSRF double-submit sur toute mutation.
 */
export async function verifyCsrfAndOrigin(req: Request): Promise<boolean> {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return false;

  const origin = req.headers.get("origin");
  let originOk = false;
  if (origin) {
    try {
      originOk = new URL(origin).host === host;
    } catch {
      originOk = false;
    }
  } else {
    const referer = req.headers.get("referer");
    if (referer) {
      try {
        originOk = new URL(referer).host === host;
      } catch {
        originOk = false;
      }
    }
  }
  if (!originOk) return false;

  // Vérification du jeton CSRF Double-Submit (cookie vs header X-CSRF-Token)
  const headerToken = req.headers.get("x-csrf-token") ?? "";
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(CSRF_COOKIE_NAME)?.value ?? "";
  if (!headerToken || !cookieToken) return false;

  const bufA = Buffer.from(headerToken, "utf8");
  const bufB = Buffer.from(cookieToken, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Vérifie la signature officielle FedaPay X-FEDAPAY-SIGNATURE (t=timestamp,s=hmac_sha256)
 * avec fenêtre anti-rejeu de 5 minutes.
 */
export function verifyFedaPayWebhookSignature(
  rawBody: string,
  sigHeader: string,
  secret: string
): boolean {
  if (!secret || !sigHeader) return false;

  const parts = sigHeader.split(",");
  let timestamp = "";
  const signatures: string[] = [];

  for (const part of parts) {
    const [k, v] = part.split("=");
    if (k?.trim() === "t" && v) timestamp = v.trim();
    if (k?.trim() === "s" && v) signatures.push(v.trim());
  }

  if (!timestamp || signatures.length === 0) return false;
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;

  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > 300) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");

  return signatures.some((sig) => {
    const providedBuf = Buffer.from(sig, "utf8");
    return (
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf)
    );
  });
}

export function isHttpsRequest(req: Request): boolean {
  const xfProto = req.headers.get("x-forwarded-proto");
  if (xfProto) return xfProto.split(",")[0]?.trim() === "https";
  return req.url.startsWith("https://");
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim().slice(0, 64);
  return "local";
}

export function generateOrderNumber(): string {
  const now = new Date();
  const ym = `${String(now.getUTCFullYear()).slice(-2)}${String(
    now.getUTCMonth() + 1
  ).padStart(2, "0")}`;
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `BDS-${ym}-${rand}`;
}

export function generatePickupCode(): string {
  return `RET-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
