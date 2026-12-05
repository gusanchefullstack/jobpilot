import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // pdf-parse (Feature 07) ships pdfjs workers + a native canvas binding; Stagehand (Feature 13)
  // ships browser-extension assets + OpenTelemetry — keep them out of the bundle
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas", "@browserbasehq/stagehand"],
  partialPrefetching: true,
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
