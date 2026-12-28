import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // El navegador que crea los PDF viaja entero y solo con la ruta que lo usa.
  serverExternalPackages: ["@sparticuz/chromium", "playwright-core"],
  // Los dos paquetes leen ficheros que Next no detecta solo: sin ellos, en Vercel la ruta ni arranca.
  // `npm run prueba:paquete` lo comprueba.
  outputFileTracingIncludes: { "/app/ficha/*/pdf": ["./node_modules/@sparticuz/chromium/**", "./node_modules/playwright-core/**"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default config;
