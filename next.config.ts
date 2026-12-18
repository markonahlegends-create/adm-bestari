import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
  allowedDevOrigins: ["*.e2b.app", "*.e2b.dev", "*.arena.ai", "localhost"],
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
      // Domain preview sandbox (proxy) berbeda dari host internal server —
      // izinkan agar server action (CRUD) tidak ditolak CSRF Next.js (error E80).
      allowedOrigins: ["*.e2b.app", "*.e2b.dev", "*.arena.ai", "*.arena.app", "*.vercel.app", "localhost:3000"],
    },
  },
};

export default nextConfig;
