import { NextResponse } from "next/server";
import { destroyRoleSession } from "@/lib/auth";
import { verifyCsrfAndOrigin } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await verifyCsrfAndOrigin(req))) {
    return NextResponse.json({ error: "Requête CSRF/origine rejetée." }, { status: 403 });
  }

  let scope: "CLIENT" | "ADMIN" | "ALL" = "CLIENT";
  try {
    const body = (await req.json()) as { scope?: string };
    if (body?.scope === "ADMIN") scope = "ADMIN";
    if (body?.scope === "ALL") scope = "ALL";
  } catch {
    // default CLIENT
  }

  if (scope === "ADMIN" || scope === "ALL") {
    await destroyRoleSession("ADMIN");
  }
  if (scope === "CLIENT" || scope === "ALL") {
    await destroyRoleSession("CLIENT");
  }

  return NextResponse.json({ ok: true });
}
