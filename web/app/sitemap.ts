import type { MetadataRoute } from "next";
import { getAllPosts, getCategories } from "@/lib/posts";
import { siteConfig } from "@/lib/site-config";
import { buildSitemap } from "@/lib/sitemap";

// output: "export"에서 메타데이터 라우트는 빌드 시 한 번 생성하는 정적 파일이어야 한다
export const dynamic = "force-static";

/** 빌드 시 `out/sitemap.xml`로 생성된다. 포함·제외 기준은 lib/sitemap.ts 참고. */
export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap({
    siteUrl: siteConfig.url,
    posts: getAllPosts(),
    categories: getCategories(),
  });
}
