/**
 * 검색 데이터 생성(서버 전용). 글 파일을 읽는 lib/posts.ts에 의존하므로 클라이언트 컴포넌트에서
 * import하지 않는다. 클라이언트는 여기서 만든 **직렬화 가능한 값**(SearchEntry[], BodyIndex)만 받는다.
 * - `getSearchEntries()` → `/search/` 페이지가 props로 넘김(요약 필드)
 * - `getBodyIndex()` → `app/search-index.json/route.ts`가 정적 JSON 파일로 export(본문)
 */
import { getAllPosts, getPostBody } from "./posts.ts";
import { toExportHref } from "./post-url.ts";
import { markdownToSearchText } from "./search-text.ts";
import type { BodyIndex, SearchEntry } from "./search.ts";

export function getSearchEntries(): SearchEntry[] {
  return getAllPosts().map((p) => ({
    slugPath: p.slugPath,
    href: toExportHref(`/posts/${p.slugPath}`),
    title: p.title,
    subtitle: p.subtitle,
    category: p.category,
    tags: p.tags,
    date: p.date,
  }));
}

export function getBodyIndex(): BodyIndex {
  const bodies: Record<string, string> = {};
  for (const p of getAllPosts()) {
    bodies[p.slugPath] = markdownToSearchText(getPostBody(p));
  }
  return { version: 1, bodies };
}
