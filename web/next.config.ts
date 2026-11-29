import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // GitHub Pages 정적 배포
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    // 부모 폴더(Jekyll)의 package-lock.json 때문에 루트가 잘못 잡히는 것 방지
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
