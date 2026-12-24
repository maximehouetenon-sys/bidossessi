import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  CSRF_COOKIE_NAME,
  generateSecureToken,
  isHttpsRequest,
} from "@/lib/security";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const cookieStore = await cookies();
  let token = cookieStore.get(CSRF_COOKIE_NAME)?.value;
  if (!token) {
    token = generateSecureToken();
    cookieStore.set(CSRF_COOKIE_NAME, token, {
      httpOnly: false, // Lu uniquement par le client JS même-origine pour envoyer X-CSRF-Token
      sameSite: "strict",
      path: "/",
      secure: isHttpsRequest(req),
      maxAge: 24 * 60 * 60,
    });
  }
  return NextResponse.json({ csrfToken: token });
}
