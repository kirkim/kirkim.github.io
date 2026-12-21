/** 한 페이지에 보여줄 글 수. 구 Jekyll 사이트의 `paginate: 10`과 맞춘다. */
export const POSTS_PER_PAGE = 10;

/** 전체 페이지 수. 글이 0개여도 홈(1페이지)은 존재하므로 최소 1. */
export function getTotalPages(totalItems: number): number {
  return Math.max(1, Math.ceil(totalItems / POSTS_PER_PAGE));
}

/** 1부터 시작하는 페이지 번호에 해당하는 구간을 잘라 준다. */
export function getPageItems<T>(items: T[], page: number): T[] {
  const start = (page - 1) * POSTS_PER_PAGE;
  return items.slice(start, start + POSTS_PER_PAGE);
}

/** 페이지 번호 → URL. 1페이지는 홈(`/`)이 정식 주소다. */
export function pageHref(page: number): string {
  return page <= 1 ? "/" : `/page/${page}`;
}

/**
 * URL 세그먼트 문자열을 페이지 번호로 해석한다.
 * `"2"`처럼 정규 표기만 허용하고 `"02"`, `"1.5"`, `"abc"`, 범위 밖 값은 null.
 */
export function parsePageParam(raw: string, totalPages: number): number | null {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const page = Number(raw);
  return page <= totalPages ? page : null;
}
