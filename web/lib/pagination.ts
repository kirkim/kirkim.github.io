/** 한 페이지에 보여줄 글 수. 구 Jekyll 사이트의 `paginate: 10`과 맞춘다. */
export const POSTS_PER_PAGE = 10;

/** 전체 페이지 수. 글이 0개여도 목록 첫 페이지는 존재하므로 최소 1. */
export function getTotalPages(totalItems: number): number {
  return Math.max(1, Math.ceil(totalItems / POSTS_PER_PAGE));
}

/** 1부터 시작하는 페이지 번호에 해당하는 구간을 잘라 준다. */
export function getPageItems<T>(items: T[], page: number): T[] {
  const start = (page - 1) * POSTS_PER_PAGE;
  return items.slice(start, start + POSTS_PER_PAGE);
}

/**
 * 페이지 번호 → URL. 1페이지는 목록의 기본 주소(`basePath`)가 정식 주소이고,
 * 2페이지부터 `<basePath>/page/N`을 붙인다.
 * - 홈: `/`, `/page/2`
 * - 카테고리: `/category/c`, `/category/c/page/2`
 */
export function pageHref(page: number, basePath = "/"): string {
  const base = basePath.replace(/\/+$/, "");
  if (page <= 1) return base === "" ? "/" : base;
  return `${base}/page/${page}`;
}

/** 페이지 번호를 한 번에 보여줄 묶음 크기. 1~10, 11~20 … 단위로 끊는다. */
export const PAGE_GROUP_SIZE = 10;

export type PageGroup = {
  /** 이 묶음의 첫·마지막 페이지 번호(포함). 마지막 묶음은 남은 만큼만. */
  start: number;
  end: number;
  /** 이전 묶음의 첫 페이지. 첫 묶음이면 null. */
  prevGroupPage: number | null;
  /** 다음 묶음의 첫 페이지. 마지막 묶음이면 null. */
  nextGroupPage: number | null;
};

/**
 * 현재 페이지가 속한 번호 묶음을 계산한다.
 * 예(17페이지, 묶음 10): 7페이지 → 1~10, 다음 11 / 14페이지 → 11~17, 이전 1.
 * 이전/다음은 한 페이지가 아니라 인접 묶음의 첫 페이지로 이동한다.
 */
export function getPageGroup(
  page: number,
  totalPages: number,
  groupSize = PAGE_GROUP_SIZE,
): PageGroup {
  const total = Math.max(1, totalPages);
  const current = Math.min(Math.max(1, page), total);
  const start = Math.floor((current - 1) / groupSize) * groupSize + 1;
  const end = Math.min(start + groupSize - 1, total);
  return {
    start,
    end,
    prevGroupPage: start > 1 ? start - groupSize : null,
    nextGroupPage: end < total ? end + 1 : null,
  };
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

/**
 * `/…/page/[page]` 정적 경로에 넘길 페이지 번호 목록(2페이지부터).
 * 1페이지의 정식 주소는 목록 기본 주소라 `page/1`은 만들지 않는다.
 * 만들 페이지가 없으면 빈 배열을 돌려주고, 자리표시 처리는 호출하는 쪽이 한다.
 */
export function getPagedSegments(totalPages: number): string[] {
  return Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) =>
    String(i + 2),
  );
}

/**
 * `output: "export"`는 generateStaticParams의 빈 배열을 빌드 오류로 처리한다.
 * 만들 페이지가 하나도 없을 때만 숫자가 아닌 이 값 하나를 넘긴다.
 * `parsePageParam`을 통과하지 못해 `notFound()`가 되고, 링크가 없는 예약 경로로 남는다.
 */
export const EMPTY_PAGE_PLACEHOLDER = "_empty";
