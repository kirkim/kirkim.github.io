/**
 * 구 Jekyll 목록 주소(태그 목록 `/tag/<이름>/`, 홈 페이지네이션 `/page-N/`) → 새 정적 경로.
 * gen-redirects가 이 목록으로 meta-refresh stub를 만든다. 서버 전용 모듈(node:fs)을 import하지 않는다.
 *
 * 카테고리 목록(`/category/<이름>/`)은 구 사이트와 새 사이트의 주소가 같아 stub가 필요 없다.
 */
import { pageHref } from "./pagination.ts";
import { categoryTagCanonicalPath } from "./taxonomy.ts";

/**
 * 구 `_featured_tags/*`(config `permalink: /tag/:name/`)의 게시 이름과 front matter의
 * category·slug. 구 태그 목록은 "그 카테고리 안에서 그 태그가 붙은 글"(`tag-blog` 레이아웃의
 * `site.tags[slug] | where: "categories", category`)이라 새 `/category/<카테고리>/<태그>/`와 같은 목록이다.
 * 파일명과 slug가 다른 것(`gnl` → get_next_line, `linux` → life, `html_css` → nodejs)이 있어
 * 이름에서 추측하지 않고 front matter를 그대로 옮겼다. `ios-swift`는 원본 파일에 확장자가 없다.
 * `name`은 Jekyll이 `:name`을 만들 때 파일명의 `_`를 `-`로 바꾼 값이다
 * (라이브에서 `/tag/42seoul-ft_cub3d/`는 404, `/tag/42seoul-ft-cub3d/`는 200 확인).
 */
export const LEGACY_TAG_PAGES: readonly {
  name: string;
  category: string;
  tag: string;
}[] = [
  { name: "42seoul-exam", category: "42seoul", tag: "exam" },
  { name: "42seoul-ft-cub3d", category: "42seoul", tag: "cub3d" },
  { name: "42seoul-ft-prinf", category: "42seoul", tag: "ft_printf" },
  { name: "42seoul-ft-server", category: "42seoul", tag: "server" },
  { name: "42seoul-gnl", category: "42seoul", tag: "get_next_line" },
  { name: "42seoul-libft", category: "42seoul", tag: "libft" },
  { name: "42seoul-netwhat", category: "42seoul", tag: "netwhat" },
  { name: "42seoul-pipex", category: "42seoul", tag: "pipex" },
  { name: "c-etc", category: "c", tag: "etc" },
  { name: "c-inout", category: "c", tag: "inout" },
  { name: "c-memory", category: "c", tag: "memory" },
  { name: "c-string", category: "c", tag: "string" },
  { name: "etc-languages", category: "etc", tag: "languages" },
  { name: "etc-linux", category: "etc", tag: "life" },
  { name: "etc-tips", category: "etc", tag: "tips" },
  { name: "ios-ios", category: "ios", tag: "ios" },
  { name: "ios-swift", category: "ios", tag: "swift" },
  { name: "javascript-basic", category: "javascript", tag: "basic" },
  { name: "javascript-html-css", category: "javascript", tag: "nodejs" },
  { name: "javascript-study", category: "javascript", tag: "study" },
];

/**
 * 구 홈 페이지네이션의 마지막 번호. `paginate: 10`, `paginate_path: '/page-:num/'`로
 * 글 165편이 17쪽이었고, jekyll-paginate는 1쪽을 `/`에만 만든다(라이브: `/page-1/`·`/page-18/` 404,
 * `/page-2/`~`/page-17/` 200). 실제로 있던 주소만 옮기므로 새 글이 늘어도 이 범위를 넘기지 않는다.
 */
export const LEGACY_HOME_LAST_PAGE = 17;

export type LegacyListRedirect = { source: string; destination: string };

/**
 * 구 태그 목록 주소 → 새 카테고리 안 태그 목록 1쪽(canonical과 같은 모양).
 * `existing`은 실제로 export되는 조합(`categoryTagParams()`)이다. 글이 없어 새 목록이 없는
 * 태그는 `skipped`로 돌려주고 stub를 만들지 않는다(없는 목적지로 보내지 않는다).
 */
export function legacyTagRedirects(
  existing: readonly { category: string; tag: string }[],
): { redirects: LegacyListRedirect[]; skipped: string[] } {
  const has = new Set(existing.map(({ category, tag }) => `${category}\0${tag}`));
  const redirects: LegacyListRedirect[] = [];
  const skipped: string[] = [];
  for (const { name, category, tag } of LEGACY_TAG_PAGES) {
    const source = `/tag/${name}/`;
    if (!has.has(`${category}\0${tag}`)) {
      skipped.push(source);
      continue;
    }
    redirects.push({ source, destination: categoryTagCanonicalPath(category, tag, 1) });
  }
  return { redirects, skipped };
}

/**
 * 구 `/page-N/` → 새 `/page/N/`. 쪽 크기(10)·최신순이 같아 번호를 그대로 대응하되, 같은 날 글 순서 차이로 일부 쪽 구성은 다를 수 있다.
 * 2쪽부터 구 범위(`LEGACY_HOME_LAST_PAGE`)와 새 전체 쪽수 중 작은 값까지만 만든다.
 */
export function legacyHomePageRedirects(totalPages: number): LegacyListRedirect[] {
  const last = Math.min(LEGACY_HOME_LAST_PAGE, totalPages);
  const redirects: LegacyListRedirect[] = [];
  for (let page = 2; page <= last; page++) {
    redirects.push({ source: `/page-${page}/`, destination: `${pageHref(page)}/` });
  }
  return redirects;
}
