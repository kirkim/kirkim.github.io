import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site-config";
import { absoluteUrl } from "@/lib/sitemap";

// output: "export"에서 메타데이터 라우트는 빌드 시 한 번 생성하는 정적 파일이어야 한다
export const dynamic = "force-static";

/**
 * 빌드 시 `out/robots.txt`로 생성된다. 모든 크롤러에 전체 허용하고 sitemap 위치를 알린다.
 * `/archive/...`나 구 URL stub을 Disallow하지 않는다: 막으면 크롤러가 그 페이지의
 * canonical·리다이렉트를 읽지 못해 오히려 정리 신호가 전달되지 않는다.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: absoluteUrl(siteConfig.url, "/sitemap.xml"),
  };
}
