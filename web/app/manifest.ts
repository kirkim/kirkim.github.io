import type { MetadataRoute } from "next";
import { buildManifest } from "@/lib/pwa";

// 정적 export에서 out/manifest.webmanifest로 만들어지고, Next가 모든 페이지 <head>에
// <link rel="manifest">를 자동으로 넣는다.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return buildManifest();
}
