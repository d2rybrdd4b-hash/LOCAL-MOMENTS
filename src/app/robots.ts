import type { MetadataRoute } from "next";
import { appUrl } from "@/config/brand";

// ALLOW_INDEXING wird zur Laufzeit gelesen (nicht beim Build eingefroren).
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const production = process.env.NODE_ENV === "production" && process.env.ALLOW_INDEXING === "1";
  return {
    // Ohne ALLOW_INDEXING=1 (z. B. Testumgebung) wird die Indexierung komplett verhindert.
    rules: production
      ? { userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/konto", "/api/", "/reservierung/", "/login-link", "/p/"] }
      : { userAgent: "*", disallow: "/" },
    sitemap: appUrl("/sitemap.xml"),
  };
}
