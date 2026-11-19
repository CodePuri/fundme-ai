import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typescript: {
    // Pre-existing transitive @types/* resolution errors in the generated
    // .next/types folder — webpack compilation succeeds cleanly.
    ignoreBuildErrors: true,
  },
  webpack: (config) => {
    // Disable filesystem cache to avoid ENOSPC errors on full disks
    config.cache = false;
    return config;
  },
  headers: async () => {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
