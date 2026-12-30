import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Three.js ships ES modules that older bundlers need transpiled; required
  // by the WebGL hero scene (R3F + Drei).
  transpilePackages: ["three"],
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
