"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * 헤더 메뉴 한 칸. 독립 페이지 메타(SitePageLink)도 이 모양을 만족하고,
 * 검색처럼 페이지 메타 목록에 속하지 않는 헤더 전용 항목도 같은 모양으로 넘긴다.
 */
export interface SiteNavLink {
  title: string;
  /** trailingSlash 설정과 같은 모양의 정적 경로, 예: /search/ */
  href: string;
}

/** `/about`과 `/about/`을 같은 경로로 비교한다(trailingSlash 설정과 무관하게). */
function samePath(a: string, b: string) {
  const strip = (p: string) => p.replace(/\/+$/, "") || "/";
  return strip(a) === strip(b);
}

/**
 * 헤더 오른쪽의 사이트 메뉴(About·Portfolio·검색). 카테고리 목록과는 별도의 nav로 두어
 * 보조기기에서도 "사이트 메뉴"와 "카테고리"가 다른 랜드마크로 읽힌다.
 * 320px 화면에서도 브랜드와 세 링크가 한 줄에 들어가도록 좁은 화면에서는 좌우 여백만 줄이고
 * (브랜드·메뉴 모두 shrink-0이라, 넘치면 줄어들지 않고 헤더 안쪽 여백 밖으로 밀려난다),
 * 터치 목표(높이·너비 44px)는 유지한다. 현재 페이지는 aria-current="page"와 강조색으로 표시한다. 현재 경로가 필요해
 * 클라이언트 컴포넌트로 분리했다(정적 경로라 usePathname은 빌드 때도 결정된다).
 */
export function SitePageNav({ links }: { links: SiteNavLink[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="사이트 메뉴" className="shrink-0">
      <ul className="flex items-center gap-x-1 text-sm font-medium">
        {links.map((link) => {
          const current = samePath(pathname, link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-11 min-w-11 items-center justify-center rounded-md px-1.5 hover:bg-surface sm:px-3 ${
                  current
                    ? "bg-accent-soft text-accent"
                    : "text-foreground hover:text-accent"
                }`}
              >
                {link.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
