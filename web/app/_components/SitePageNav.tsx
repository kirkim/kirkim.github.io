"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SitePageLink } from "@/lib/site-pages";

/** `/about`과 `/about/`을 같은 경로로 비교한다(trailingSlash 설정과 무관하게). */
function samePath(a: string, b: string) {
  const strip = (p: string) => p.replace(/\/+$/, "") || "/";
  return strip(a) === strip(b);
}

/**
 * 헤더 오른쪽의 사이트 메뉴(About·Portfolio). 카테고리 목록과는 별도의 nav로 두어
 * 보조기기에서도 "사이트 메뉴"와 "카테고리"가 다른 랜드마크로 읽힌다.
 * 현재 페이지는 aria-current="page"와 강조색으로 표시한다. 현재 경로가 필요해
 * 클라이언트 컴포넌트로 분리했다(정적 경로라 usePathname은 빌드 때도 결정된다).
 */
export function SitePageNav({ links }: { links: SitePageLink[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="사이트 메뉴" className="shrink-0">
      <ul className="flex items-center gap-x-1 text-sm font-medium">
        {links.map((link) => {
          const current = samePath(pathname, link.href);
          return (
            <li key={link.slug}>
              <Link
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-md px-3 hover:bg-surface ${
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
