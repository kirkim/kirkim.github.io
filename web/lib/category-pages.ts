import { getCategories, getPostsByCategory } from "./posts.ts";
import {
  EMPTY_PAGE_PLACEHOLDER,
  getPagedSegments,
  getTotalPages,
  parsePageParam,
} from "./pagination.ts";

/**
 * 카테고리 목록 라우트(`/category/<이름>`, `/archive/<이름>` 및 각 `/page/N`)가 함께 쓰는
 * 정적 경로·파라미터 해석. 서버 전용(lib/posts.ts가 node:fs를 쓴다).
 */

/** `[category]` 정적 경로: 글이 있는 카테고리 전부 */
export function categoryParams(): { category: string }[] {
  return getCategories().map((c) => ({ category: c.name }));
}

/**
 * `[category]/page/[page]` 정적 경로: 카테고리마다 2페이지부터.
 * 어느 카테고리도 2페이지가 없으면 `output: "export"`가 빈 배열을 거부하므로
 * 숫자가 아닌 자리표시 하나만 넘긴다(본문은 notFound, 홈 `/page/[page]`와 같은 처리).
 */
export function categoryPagedParams(): { category: string; page: string }[] {
  const params = getCategories().flatMap((c) =>
    getPagedSegments(getTotalPages(c.count)).map((page) => ({
      category: c.name,
      page,
    })),
  );
  if (params.length > 0) return params;
  return [
    {
      category: getCategories()[0]?.name ?? EMPTY_PAGE_PLACEHOLDER,
      page: EMPTY_PAGE_PLACEHOLDER,
    },
  ];
}

/**
 * URL 세그먼트를 해석해 카테고리 글과 페이지 번호를 돌려준다. 없는 카테고리·범위 밖·
 * 정규 표기가 아닌 번호면 null. `minPage`는 `/page/N` 라우트에서 2(1페이지는 기본 주소)다.
 */
export function resolveCategoryListing(
  rawCategory: string,
  rawPage: string,
  minPage = 1,
) {
  const category = safeDecode(rawCategory);
  const posts = getPostsByCategory(category);
  if (posts.length === 0) return null;
  const page = parsePageParam(rawPage, getTotalPages(posts.length));
  if (page === null || page < minPage) return null;
  return { category, posts, page };
}

/** 정적 export에서 params는 보통 디코딩돼 오지만, 한글·공백 이름에 대비해 한 번 더 확인한다. */
function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
