import type { NextConfig } from "next";

/**
 * Bewusste Entscheidung: Cache Components ist deaktiviert.
 * Fast alle Seiten hängen von Sitzung, Sprache oder Live-Verfügbarkeit ab und
 * werden ohnehin pro Anfrage gerendert. Das klassische Modell ist für ein kleines
 * Team einfacher zu warten (siehe docs/ARCHITEKTUR.md).
 */
const nextConfig: NextConfig = {
  cacheComponents: false,
  serverExternalPackages: ["pg", "sharp", "nodemailer"],
  poweredByHeader: false,
  experimental: {
    // Bilder (max. 8 MB) und Nachweise (max. 10 MB) werden per Server Action hochgeladen
    serverActions: { bodySizeLimit: "24mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
    ];
  },
};

export default nextConfig;
