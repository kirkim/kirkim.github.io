import Link from "next/link";
import { categoryPageHref } from "@/lib/category-href";
import { categoryTagHref, type CategoryTag } from "@/lib/taxonomy";

/**
 * 카테고리 독립 목록의 하위 태그 탐색. "전체"(카테고리 목록)와 글이 있는 태그만 링크로 둔다.
 * - 좁은 화면: 한 줄 가로 스크롤 칩, 터치 표적 44px(min-h-11)
 * - sm 이상: 줄바꿈되는 칩, 36px
 * 선택 상태는 서버가 넘긴 `activeTag`로 정한다(이 화면은 레이아웃 유지가 필요 없어 서버 컴포넌트).
 * 칩 안 `sr-only`(absolute) 글자가 스크롤 영역 밖 문서 기준으로 배치돼 페이지 전체를 가로로
 * 넓히지 않도록 nav를 `relative`로 둔다.
 * 2페이지 이후에도 같은 묶음이므로 `aria-current`는 `page`가 아니라 `true`를 쓴다(홈 사이드바와 같은 규칙).
 */
export function CategoryTagNav({
  category,
  categoryCount,
  tags,
  activeTag,
}: {
  category: string;
  categoryCount: number;
  tags: CategoryTag[];
  /** 선택된 태그 slug. 카테고리 전체 목록이면 null. */
  activeTag: string | null;
}) {
  if (tags.length === 0) return null;
  const items = [
    {
      key: null,
      label: "전체",
      href: categoryPageHref(category),
      count: categoryCount,
    },
    ...tags.map((t) => ({
      key: t.slug,
      label: t.title,
      href: categoryTagHref(category, t.slug),
      count: t.count,
    })),
  ];
  const base =
    "flex min-h-11 items-center gap-1.5 rounded-full px-3.5 sm:min-h-9";
  return (
    <nav aria-label="하위 태그" className="relative -mx-5 overflow-x-auto px-5 pt-4 pb-1 sm:mx-0 sm:overflow-visible sm:px-0">
      <ul className="flex gap-1.5 text-sm whitespace-nowrap sm:flex-wrap">
        {items.map((item) => {
          const active = item.key === activeTag;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "true" : undefined}
                className={
                  active
                    ? `${base} bg-accent-soft font-semibold text-accent`
                    : `${base} border border-line text-muted hover:text-foreground`
                }
              >
                {item.label}
                <span className="text-xs tabular-nums opacity-80">
                  {item.count}
                  <span className="sr-only">편</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
