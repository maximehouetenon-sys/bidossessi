import { NextResponse, type NextRequest } from "next/server";

function isLocalOrPrivateHost(host: string): boolean {
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("10.") ||
    hostname.startsWith("172.")
  );
}

const SAFE_HOST_RE = /^[a-z0-9.-]+(:\d{1,5})?$/i;

export function proxy(req: NextRequest) {
  const rawHost = (req.headers.get("host") || "").trim();
  const proto =
    req.headers.get("x-forwarded-proto") ||
    req.nextUrl.protocol.replace(":", "");

  // Force HTTPS en production sur tout domaine public valide
  if (
    process.env.NODE_ENV === "production" &&
    proto === "http" &&
    rawHost &&
    SAFE_HOST_RE.test(rawHost) &&
    !isLocalOrPrivateHost(rawHost)
  ) {
    const finalHost = process.env.CANONICAL_HOST?.trim() || rawHost;
    const httpsUrl = new URL(
      `https://${finalHost}${req.nextUrl.pathname}${req.nextUrl.search}`
    );
    return NextResponse.redirect(httpsUrl, 308);
  }

  // Sous-domaine admin/gestion -> rewrite vers l'interface d'administration
  const hostname = rawHost.split(":")[0]?.toLowerCase() ?? "";
  if (
    (hostname.startsWith("admin.") || hostname.startsWith("gestion.")) &&
    (req.nextUrl.pathname === "/" || req.nextUrl.pathname === "")
  ) {
    const url = req.nextUrl.clone();
    url.pathname = "/gestion-bidossessi";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
