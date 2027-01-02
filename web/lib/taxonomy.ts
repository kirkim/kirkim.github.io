/**
 * 카테고리·하위 태그의 표시명과 순서, 그리고 카테고리 안 태그 목록 주소.
 *
 * 원본은 구 Jekyll 사이트의 `_featured_categories/*.md`, `_featured_tags/*`(front matter의
 * title·slug·category·order)다. 글의 front matter에는 slug(`tags: [swift]`)만 있으므로
 * 화면에 보일 이름("Swift", "Memory함수")과 순서는 여기서 붙인다.
 *
 * - 목록에 무엇을 보여 줄지는 **실제 글**이 정한다(`buildCategoryTags`). 여기 정의가 있어도
 *   글이 0편인 태그는 링크를 만들지 않고, 정의가 없는 태그라도 글이 있으면 slug 그대로 보여 준다.
 * - 서버 전용 모듈(node:fs)을 import하지 않아 테스트·클라이언트 컴포넌트에서도 쓸 수 있다.
 */
import { categoryPageHref } from "./category-href.ts";
import { pageHref } from "./pagination.ts";

type Meta = { title: string; order: number };

/** `_featured_categories`의 title·order. 글이 있는 카테고리는 모두 여기 있다. */
const CATEGORY_META: Record<string, Meta> = {
  c: { title: "C", order: 4 },
  "42seoul": { title: "42Seoul", order: 5 },
  javascript: { title: "JavaScript", order: 6 },
  ios: { title: "iOS", order: 7 },
  etc: { title: "ETC", order: 8 },
};

/**
 * `_featured_tags`의 title·order(카테고리 안 순서). 키는 `카테고리 → 태그 slug`.
 * 같은 slug가 다른 카테고리에 있을 수 있어(`etc`는 c 카테고리의 태그이기도 하다) 카테고리로 나눈다.
 * Jekyll 파일명과 slug가 다른 것(`42seoul-gnl` → `get_next_line`, `etc-linux` → `life`,
 * `javascript-html_css` → `nodejs`)은 글이 실제로 쓰는 slug를 기준으로 적었다.
 */
const TAG_META: Record<string, Record<string, Meta>> = {
  "42seoul": {
    libft: { title: "Libft", order: 1 },
    get_next_line: { title: "Get_next_line", order: 2 },
    ft_printf: { title: "ft_printf", order: 3 },
    netwhat: { title: "Netwhat", order: 4 },
    cub3d: { title: "Cub3d", order: 5 },
    exam: { title: "Exam", order: 6 },
    server: { title: "Server", order: 7 },
    pipex: { title: "Pipex", order: 8 },
  },
  c: {
    string: { title: "String함수", order: 1 },
    memory: { title: "Memory함수", order: 2 },
    inout: { title: "입출력함수", order: 3 },
    etc: { title: "ETC", order: 4 },
  },
  etc: {
    languages: { title: "Languages", order: 1 },
    life: { title: "Life", order: 2 },
    tips: { title: "Tips", order: 3 },
  },
  ios: {
    swift: { title: "Swift", order: 1 },
    ios: { title: "iOS", order: 2 },
  },
  javascript: {
    basic: { title: "Basic", order: 1 },
    study: { title: "Study", order: 2 },
    nodejs: { title: "NodeJs", order: 3 },
  },
};

/**
 * 태그 slug로 쓸 수 없는 값. `/category/<c>/page/N`(카테고리 페이지네이션)의 정적 세그먼트
 * `page`와 겹치면 그 태그 목록 주소가 페이지네이션 라우트에 가려지므로 만들지 않는다.
 */
export const RESERVED_TAG_SLUGS: ReadonlySet<string> = new Set(["page"]);

/** 카테고리 표시명. 정의가 없으면 slug 그대로. */
export function categoryTitle(category: string): string {
  return CATEGORY_META[category]?.title ?? category;
}

/** 태그 표시명. 정의가 없으면 slug 그대로. */
export function tagTitle(category: string, tag: string): string {
  return TAG_META[category]?.[tag]?.title ?? tag;
}

export type CategoryTag = { slug: string; title: string; count: number };

/**
 * 한 카테고리의 하위 태그 목록(글이 1편 이상인 태그만).
 * 순서: Jekyll order → 정의 없는 태그는 그 뒤에 slug 사전순. 한 글의 같은 태그 중복은 한 번만 센다.
 */
export function buildCategoryTags(
  posts: readonly { category: string; tags: readonly string[] }[],
  category: string,
): CategoryTag[] {
  const counts = new Map<string, number>();
  for (const p of posts) {
    if (p.category !== category) continue;
    for (const tag of new Set(p.tags)) {
      if (!tag || RESERVED_TAG_SLUGS.has(tag)) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  const order = (tag: string) =>
    TAG_META[category]?.[tag]?.order ?? Number.POSITIVE_INFINITY;
  return [...counts.entries()]
    .map(([slug, count]) => ({ slug, title: tagTitle(category, slug), count }))
    .sort((a, b) => order(a.slug) - order(b.slug) || a.slug.localeCompare(b.slug));
}

/** 카테고리 안 태그 목록 1페이지 주소: `/category/<카테고리>/<태그>` */
export function categoryTagHref(category: string, tag: string): string {
  return `${categoryPageHref(category)}/${encodeURIComponent(tag)}`;
}

/** 태그 목록 canonical(끝 슬래시 포함). 태그 목록은 이 주소 하나뿐이라 자기 자신을 가리킨다. */
export function categoryTagCanonicalPath(
  category: string,
  tag: string,
  page: number,
): string {
  return `${pageHref(page, categoryTagHref(category, tag))}/`;
}

export type CategoryMenuTag = { slug: string; title: string; count: number; href: string };
export type CategoryMenuItem = {
  slug: string;
  title: string;
  count: number;
  /** 카테고리 전체 글 목록 주소 `/category/<카테고리>` */
  href: string;
  /** 글이 있는 하위 태그(`buildCategoryTags` 순서). 없으면 빈 배열. */
  tags: CategoryMenuTag[];
};

/**
 * 상단 카테고리 드롭다운 데이터(2계층). 카테고리 순서는 넘겨받은 `categories` 순서를 그대로 쓰고,
 * 표시명·하위 태그·주소는 카테고리 독립 목록과 같은 함수로 만든다(주소 체계를 새로 만들지 않는다).
 * 서버에서 만든 뒤 클라이언트 메뉴에는 이 직렬화 가능한 값만 넘긴다.
 */
export function buildCategoryMenu(
  posts: readonly { category: string; tags: readonly string[] }[],
  categories: readonly { name: string; count: number }[],
): CategoryMenuItem[] {
  return categories.map((c) => ({
    slug: c.name,
    title: categoryTitle(c.name),
    count: c.count,
    href: categoryPageHref(c.name),
    tags: buildCategoryTags(posts, c.name).map((t) => ({
      ...t,
      href: categoryTagHref(c.name, t.slug),
    })),
  }));
}
