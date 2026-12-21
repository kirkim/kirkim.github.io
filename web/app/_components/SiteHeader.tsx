import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

/**
 * 모든 페이지 공통 헤더. 브랜드(홈 링크)와 실제 카테고리 링크만 둔다.
 * 검색·소개처럼 아직 없는 기능은 자리만 차지하는 가짜 링크를 만들지 않는다.
 * 좁은 화면에서는 카테고리 줄이 브랜드 아래로 내려가고 가로로 스크롤된다.
 * 좁은 화면(터치)에서는 링크 높이를 44px(min-h-11) 이상으로 두고, sm 이상은 한 줄 정렬을 유지한다.
 */
export function SiteHeader({
  categories,
}: {
  categories: { name: string }[];
}) {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-y-1 px-5 py-1 sm:flex-row sm:items-center sm:gap-x-8 sm:py-0 sm:min-h-16">
        <Link
          href="/"
          className="flex min-h-11 shrink-0 items-center gap-2 self-start text-xl font-bold tracking-tight sm:self-auto"
        >
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-md bg-accent text-sm text-background"
          >
            K
          </span>
          {siteConfig.title}
        </Link>
        <nav
          aria-label="카테고리"
          className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0"
        >
          <ul className="flex gap-x-1 text-sm whitespace-nowrap">
            {categories.map((c) => (
              <li key={c.name}>
                <Link
                  href={`/category/${c.name}`}
                  className="flex min-h-11 items-center rounded-md px-2.5 text-muted hover:bg-surface hover:text-foreground sm:min-h-0 sm:py-1.5"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
