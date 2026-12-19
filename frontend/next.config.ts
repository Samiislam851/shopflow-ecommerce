import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "rokbucket.rokomari.io" },
      { protocol: "https", hostname: "www.startech.com.bd" },
    ],
  },
  partialPrefetching: true,
  // The browser calls /api/v1/* on this origin; Next forwards it to the backend. That keeps the
  // refresh cookie first-party and means the backend needs no CORS setup.
  async rewrites() {
    const api = process.env.API_URL ?? "http://127.0.0.1:8000/api/v1";
    return [{ source: "/api/v1/:path*", destination: `${api}/:path*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
