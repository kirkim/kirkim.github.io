import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { getSitePageLinks } from "@/lib/site-pages";
import { SitePageNav, type SiteNavLink } from "@/app/_components/SitePageNav";

/**
 * 헤더에서만 쓰는 검색 진입점. 검색은 독립 페이지(content/pages) 메타가 아니므로
 * getSitePageLinks()에 섞지 않고(사이트맵 등 그 목록을 쓰는 다른 곳에 영향 없음)
 * 헤더 메뉴 끝에만 덧붙인다.
 */
const SEARCH_LINK: SiteNavLink = { title: "검색", href: "/search/" };

/**
 * 모든 페이지 공통 헤더. 두 줄로 역할을 나눈다.
 * - 윗줄: 브랜드(홈 링크)와 사이트 메뉴(About·Portfolio·검색). 화면 폭과 무관하게 항상 같은 줄.
 * - 아랫줄: "카테고리" 라벨이 붙은 글 카테고리 링크. 개수가 많아 가로로 스크롤된다.
 * 두 메뉴는 서로 다른 nav 랜드마크(aria-label)라 보조기기에서도 구분된다.
 * 좁은 화면(터치)에서는 링크 높이를 44px(min-h-11) 이상으로 둔다.
 */
export function SiteHeader({
  categories,
}: {
  categories: { name: string }[];
}) {
  const links = [...getSitePageLinks(), SEARCH_LINK];
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-5xl min-h-14 items-center justify-between gap-x-2 px-5 sm:min-h-16 sm:gap-x-4">
        <Link
          href="/"
          className="flex min-h-11 shrink-0 items-center gap-2 text-xl font-bold tracking-tight"
        >
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-md bg-accent text-sm text-background"
          >
            K
          </span>
          {siteConfig.title}
        </Link>
        <SitePageNav links={links} />
      </div>
      <div className="border-t border-line bg-surface/60">
        <nav
          aria-labelledby="site-category-nav-label"
          className="mx-auto flex w-full max-w-5xl items-center gap-x-3 px-5"
        >
          <span
            id="site-category-nav-label"
            className="shrink-0 text-xs font-semibold tracking-wider text-muted"
          >
            카테고리
          </span>
          <ul className="-mr-5 flex min-w-0 flex-1 gap-x-1 overflow-x-auto pr-5 text-sm whitespace-nowrap sm:mr-0 sm:pr-0">
            {categories.map((c) => (
              <li key={c.name}>
                <Link
                  href={`/category/${c.name}`}
                  className="flex min-h-11 items-center rounded-md px-2.5 text-muted hover:bg-background hover:text-foreground sm:min-h-10"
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
