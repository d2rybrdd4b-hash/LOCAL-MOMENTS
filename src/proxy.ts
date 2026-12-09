import { NextResponse, type NextRequest } from "next/server";

/**
 * Leichtgewichtiger Proxy: gibt den aktuellen Pfad an Server-Komponenten weiter
 * (für Weiterleitungen nach dem Login). Keine Datenbankzugriffe hier.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-aoc-path", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/|media/|demo/|favicon|icon|robots.txt|sitemap.xml).*)"],
};
