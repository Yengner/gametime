import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  expireTime: 3600, // in Cache-Control, a saved page may be used for up to an hour
  output: "standalone",
  partialPrefetching: false,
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
