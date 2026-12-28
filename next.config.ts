import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // CV's en scans van handgeschreven formulieren gaan als File-argument mee met
      // een Server Action — de default van 1MB is te krap daarvoor.
      bodySizeLimit: "10mb",
    },
  },
  // Beveiligingsheaders. Inlog- en beheerpagina's mogen niet in een iframe (clickjacking); alleen de
  // /embed/*-formulieren worden bewust op andere websites ingesloten en krijgen dus geen frame-regel.
  async headers() {
    const common = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    return [
      { source: "/:path*", headers: common },
      {
        source: "/((?!embed/).*)",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
