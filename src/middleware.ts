import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const host = request.headers.get("host") || "";
  const { pathname } = request.nextUrl;

  // Admin subdomain → rewrite to admin page
  if (host.startsWith("admin.") || host.startsWith("gestion.")) {
    if (pathname === "/" || pathname === "") {
      const url = request.nextUrl.clone();
      url.pathname = "/gestion-bidossessi";
      return NextResponse.rewrite(url);
    }
  }

  // Client subdomain → ensure storefront (default behavior, no rewrite needed)
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api).*)"],
};