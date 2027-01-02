"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { categoryFromHomePath, homeCategoryHref } from "@/lib/category-href";
import { categoryTitle } from "@/lib/taxonomy";

/**
 * 홈 목록의 카테고리 탐색(지식 아카이브 영역). 홈 레이아웃(`app/(home)/layout.tsx`)에 있어
 * 항목을 고르면 레이아웃(소개·사이드바)은 그대로 두고 가운데 목록 페이지만 바뀐다.
 * - 데스크톱: 왼쪽 사이드(`CategorySidebar`)
 * - 좁은 화면: 목록 위 가로 스크롤 탭(`CategoryTabs`)
 *
 * 레이아웃은 하위 경로의 params를 받지 못하므로, 선택 상태는 주소(`usePathname`)에서 읽는다.
 * 그래서 이 파일만 클라이언트 컴포넌트다. 데이터는 서버가 넘긴 카테고리 이름·글 수뿐이고
 * 글 파일을 읽는 서버 모듈(lib/posts.ts)은 import하지 않는다.
 */
type CategoryNavProps = {
  categories: { name: string; count: number }[];
  totalPosts: number;
};

function useNavItems({ categories, totalPosts }: CategoryNavProps) {
  const current = categoryFromHomePath(usePathname() ?? "/");
  return [
    { key: null, label: "모든 글", href: "/", count: totalPosts },
    ...categories.map((c) => ({
      key: c.name,
      label: categoryTitle(c.name),
      href: homeCategoryHref(c.name),
      count: c.count,
    })),
  ].map((item) => ({ ...item, active: item.key === current }));
}

export function CategorySidebar(props: CategoryNavProps) {
  const items = useNavItems(props);
  return (
    <aside className="hidden md:block">
      <nav
        aria-label="카테고리별 글"
        className="sticky top-6 rounded-lg bg-surface p-3"
      >
        <p className="px-2 pb-2 text-xs font-semibold text-muted">카테고리</p>
        <ul className="space-y-0.5 text-sm">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                // 2페이지 이후에도 같은 묶음 안이므로 page가 아니라 true로 표시한다
                aria-current={item.active ? "true" : undefined}
                className={
                  item.active
                    ? "flex justify-between rounded-md bg-accent-soft px-2 py-1.5 font-semibold text-accent"
                    : "flex justify-between rounded-md px-2 py-1.5 text-muted hover:text-foreground"
                }
              >
                <span>{item.label}</span>
                <span className="tabular-nums">{item.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

export function CategoryTabs(props: CategoryNavProps) {
  const items = useNavItems(props);
  return (
    <nav
      aria-label="카테고리별 글"
      className="-mx-5 mb-4 overflow-x-auto px-5 md:hidden"
    >
      <ul className="flex gap-1.5 text-sm whitespace-nowrap">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.active ? "true" : undefined}
              className={
                item.active
                  ? "flex min-h-11 items-center gap-1.5 rounded-full bg-accent-soft px-3.5 font-semibold text-accent"
                  : "flex min-h-11 items-center gap-1.5 rounded-full border border-line px-3.5 text-muted hover:text-foreground"
              }
            >
              {item.label}
              <span className="text-xs tabular-nums opacity-80">{item.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
