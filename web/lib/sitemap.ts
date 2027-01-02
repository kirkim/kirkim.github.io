/**
 * 검색엔진용 sitemap.xml 항목을 만드는 순수 함수. `app/sitemap.ts`가 실데이터를 넘겨 호출한다.
 * (fs를 직접 읽지 않아 테스트에서 가짜 데이터로 검증할 수 있다.)
 *
 * 포함 기준 — "자기 자신이 canonical인 색인 대상 페이지"만 넣는다.
 * - 홈 `/`
 * - 독립 페이지 `/about/`·`/portfolio/` (헤더 메뉴와 같은 `getSitePageLinks()` 목록)
 * - 카테고리 독립 목록 1페이지 `/category/<이름>/`
 * - 카테고리 안 태그 목록 1페이지 `/category/<이름>/<태그>/` (정적 경로와 같은 `categoryTagParams()` 목록)
 * - 글 상세 `/posts/<slug>/` 전부
 *
 * 경로는 각 페이지의 canonical을 만드는 함수(`categoryCanonicalPath`·`categoryTagCanonicalPath`)나
 * 메뉴 href를 그대로 재사용해, sitemap 주소와 페이지가 선언한 canonical이 어긋나지 않게 한다.
 *
 * 제외 기준
 * - `/archive/<이름>/...`: 같은 목록의 canonical이 `/category/...`라서 중복이다.
 * - 페이지네이션 2페이지 이후(`/page/N/`, `/category/<이름>/page/N/`): 고유 본문이 없는 목록이고
 *   글이 추가될 때마다 내용이 한 칸씩 밀린다. 1페이지의 번호 링크로 충분히 발견된다.
 * - 구 Jekyll `.html` 리다이렉트 stub: 이동용 페이지라 색인 대상이 아니다.
 * - 404·`_empty` 자리표시 경로.
 * - `/search/`: 질의를 입력해야 결과가 브라우저에서 그려지는 도구 진입점이다. 색인할 고유 본문이 없고
 *   글은 위 목록으로 이미 발견된다. (페이지 자체의 canonical·robots 메타데이터는 건드리지 않는다.)
 *
 * lastmod는 넣지 않는다. 글 front matter에는 발행일(`date`)만 있고 수정일 필드가 없다.
 * 발행일을 lastmod로 쓰면 "그 뒤로 바뀌지 않았다"는 잘못된 신호가 되고, 파일 mtime·git 날짜는
 * 이관 시점으로 일괄 갱신돼 의미가 없다. 정확하지 않은 lastmod보다 없는 편이 낫다.
 * changeFrequency·priority도 주요 검색엔진이 무시하므로 생략한다.
 */
import type { MetadataRoute } from "next";
import { categoryCanonicalPath } from "./category-href.ts";
import { toExportHref } from "./post-url.ts";
import { categoryTagCanonicalPath } from "./taxonomy.ts";

export interface SitemapInput {
  /** 운영 절대 주소, 예: https://kirkim.github.io (끝 슬래시 유무 무관) */
  siteUrl: string;
  posts: readonly { slugPath: string }[];
  categories: readonly { name: string }[];
  /** 독립 페이지 링크. href는 이미 정적 export 모양(끝 슬래시 포함), 예: /about/ */
  sitePages: readonly { href: string }[];
  /** 글이 있는 카테고리·태그 조합(디코딩된 이름). 태그 목록 정적 경로와 같은 목록이어야 한다. */
  categoryTags: readonly { category: string; tag: string }[];
}

/** 루트 상대 경로(이미 세그먼트 인코딩·끝 슬래시 포함)를 운영 절대 URL로 바꾼다. */
export function absoluteUrl(siteUrl: string, path: string): string {
  return `${siteUrl.replace(/\/+$/, "")}${path}`;
}

/** sitemap에 넣을 루트 상대 경로 목록(중복 제거, 홈 → 독립 페이지 → 카테고리 → 태그 → 글 순). */
export function sitemapPaths(
  input: Omit<SitemapInput, "siteUrl">,
): string[] {
  const paths = [
    "/",
    ...input.sitePages.map((p) => p.href),
    ...input.categories.map((c) => categoryCanonicalPath(c.name, 1)),
    ...input.categoryTags.map((t) => categoryTagCanonicalPath(t.category, t.tag, 1)),
    ...input.posts.map((p) => toExportHref(`/posts/${p.slugPath}`)),
  ];
  return [...new Set(paths)];
}

export function buildSitemap(input: SitemapInput): MetadataRoute.Sitemap {
  return sitemapPaths(input).map((path) => ({
    url: absoluteUrl(input.siteUrl, path),
  }));
}
