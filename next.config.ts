import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    // Keep the old origin's recovery tool available during migration.
    // Fragment-only invitations stay on the device. Redirects preserve the fragment.
    return [
      {source:"/sfida",destination:"/?view=home",permanent:false},
      {source:"/gruppo",destination:"/?view=friends",permanent:false},
      ...["/", "/gioca", "/play", "/tattiche", "/tactics", "/admin"].map(source=>({
      source,
      has:[{type:"host" as const,value:"www\\.chessfive\\.com"}],
      destination:"https://chessfive.com"+source,
      permanent:false,
    }))];
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Hostinger blocks the loopback sockets Turbopack uses for CSS loaders.
    turbopackPluginRuntimeStrategy: "workerThreads",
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
