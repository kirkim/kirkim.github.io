import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // GitHub Pages 정적 배포
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    // 앱 루트를 web/로 고정한다. 상위 폴더(저장소·워크트리 바깥)에 lockfile이 있어도 루트가 바뀌지 않게 한다
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // next dev가 AGENTS.md(에이전트용 안내 블록)를 생성·재생성하지 않도록 끈다
  agentRules: false,
};

export default nextConfig;
