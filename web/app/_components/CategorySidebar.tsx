import Link from "next/link";

/**
 * 글 목록 옆의 카테고리 탐색(지식 아카이브 영역).
 * 데스크톱에서만 왼쪽 사이드로 보이고, 좁은 화면에서는 헤더의 카테고리 줄이 같은 역할을 한다.
 * `current`는 지금 보고 있는 목록을 표시하는 데만 쓴다. `null`은 "모든 글"(홈 목록)이다.
 * 지금은 홈 목록만 쓰지만, 후속 카테고리 페이지 PR에서 `current={category}`로 같은 사이드를
 * 재사용할 수 있도록 prop으로 열어 두었다.
 */
export function CategorySidebar({
  categories,
  totalPosts,
  current,
}: {
  categories: { name: string; count: number }[];
  totalPosts: number;
  /** 선택된 카테고리 이름. 홈 목록은 null */
  current: string | null;
}) {
  const items = [
    { key: null, label: "모든 글", href: "/", count: totalPosts },
    ...categories.map((c) => ({
      key: c.name,
      label: c.name,
      href: `/category/${c.name}`,
      count: c.count,
    })),
  ];

  return (
    <aside className="hidden md:block">
      <nav
        aria-label="카테고리별 글"
        className="sticky top-6 rounded-lg bg-surface p-3"
      >
        <p className="px-2 pb-2 text-xs font-semibold text-muted">카테고리</p>
        <ul className="space-y-0.5 text-sm">
          {items.map((item) => {
            const active = item.key === current;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  // 홈 2페이지 이후에도 "모든 글" 묶음 안에 있으므로 page가 아니라 true로 표시한다
                  aria-current={active ? "true" : undefined}
                  className={
                    active
                      ? "flex justify-between rounded-md bg-accent-soft px-2 py-1.5 font-semibold text-accent"
                      : "flex justify-between rounded-md px-2 py-1.5 text-muted hover:text-foreground"
                  }
                >
                  <span>{item.label}</span>
                  <span className="tabular-nums">{item.count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
