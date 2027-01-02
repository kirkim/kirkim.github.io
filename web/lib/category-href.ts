/**
 * 카테고리 목록 주소. 같은 카테고리라도 들어온 곳에 따라 두 화면이 있다.
 * - 상단 네비게이션 → 독립 목록 페이지 `/category/<이름>`
 * - 홈 왼쪽(모바일은 목록 위) 카테고리 → 소개·사이드바를 유지한 채 가운데 목록만 바뀌는 `/archive/<이름>`
 *
 * `/archive`는 구 Jekyll 리다이렉트 경로(`/<카테고리>/YYYY/...`)나 기존 라우트와 겹치지 않는다.
 * 서버 전용 모듈(node:fs)을 import하지 않으므로 클라이언트 컴포넌트에서도 쓸 수 있다.
 */
import { pageHref } from "./pagination.ts";

export function categoryPageHref(category: string): string {
  return `/category/${encodeURIComponent(category)}`;
}

export function homeCategoryHref(category: string): string {
  return `/archive/${encodeURIComponent(category)}`;
}

/**
 * 카테고리 목록의 canonical 경로. 같은 목록이 홈(`/archive/...`)과 독립 페이지(`/category/...`)
 * 두 주소에 있으므로, 둘 다 같은 카테고리·같은 페이지 번호의 독립 페이지 주소를 가리킨다.
 * `trailingSlash: true`로 export되어 실제 응답 주소가 `/category/c/`이므로 끝에 `/`를 붙인다.
 */
export function categoryCanonicalPath(category: string, page: number): string {
  return `${pageHref(page, categoryPageHref(category))}/`;
}

/** 홈 목록 경로에서 선택된 카테고리를 읽는다. 모든 글(`/`, `/page/N`)이면 null. */
export function categoryFromHomePath(pathname: string): string | null {
  const m = /^\/archive\/([^/]+)/.exec(pathname);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
}
