import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The whole app is request-time data (auth + Postgres); classic dynamic
  // rendering is the right model, so Cache Components stays off.
  cacheComponents: false,
  output: "standalone",
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
