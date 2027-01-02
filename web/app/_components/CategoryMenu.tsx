"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { CategoryMenuItem } from "@/lib/taxonomy";

/** 드롭다운 너비 상한(px)과 화면 가장자리 여백(px, 헤더의 px-5와 같다). */
const PANEL_MAX_WIDTH = 240;
const GUTTER = 20;

type Open = { slug: string; style: CSSProperties };

/** 현재 주소에서 `/category/<카테고리>[/<태그>]`를 읽는다. 카테고리 페이지가 아니면 null. */
function currentFromPath(pathname: string): { category: string; tag: string | null } | null {
  const m = /^\/category\/([^/]+)(?:\/([^/]+))?/.exec(pathname);
  if (!m) return null;
  const decode = (s: string) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  const tag = m[2] && m[2] !== "page" ? decode(m[2]) : null;
  return { category: decode(m[1]), tag };
}

/**
 * 상단 카테고리 메뉴(2계층). WAI-ARIA APG의 "Disclosure Navigation Menu" 패턴을 따른다.
 * - 상위 카테고리는 링크가 아니라 `aria-expanded` 버튼이다. 누르면 아래에 링크 목록이 열린다:
 *   "<카테고리> 전체 글" + 글이 있는 하위 태그. 하위 태그가 없는 카테고리는 바로 링크로 둔다.
 * - menu/menuitem 역할은 쓰지 않는다(앱 메뉴용이라 화살표 키 조작을 약속하게 된다).
 *   목록 안은 평범한 링크라 Tab/Shift+Tab, Enter로 쓴다.
 * - 한 번에 하나만 열린다. Escape는 닫고 버튼으로 포커스를 돌려준다. 링크 선택, 바깥 클릭,
 *   메뉴 밖으로 포커스가 나가면 닫힌다.
 *
 * 카테고리 줄은 가로 스크롤(overflow-x-auto) 영역이라 그 안에 absolute 패널을 두면 잘린다.
 * 패널을 스크롤 영역 밖으로 빼면 DOM 순서가 "버튼 → 다음 버튼 … → 패널"이 되어 Tab이 하위 링크로
 * 가지 않는다. 그래서 패널은 DOM상 트리거 버튼 바로 뒤(같은 li)에 두어 Tab 순서를
 * "버튼 → 하위 링크 → 다음 버튼"으로 지키고, 화면 배치만 `position: fixed`로 스크롤 영역의
 * 잘림에서 빼낸다(overflow는 fixed 자손을 자르지 않는다). 위치는 연 순간·스크롤·크기 변화 때
 * 버튼 위치를 재서, 헤더 폭 안(좌우 여백 20px)에 들어오도록 왼쪽·위·너비를 정한다.
 */
export function CategoryMenu({ items }: { items: CategoryMenuItem[] }) {
  const pathname = usePathname() ?? "/";
  const current = currentFromPath(pathname);
  const [open, setOpen] = useState<Open | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const panelId = useId();

  // 다른 화면으로 이동하면(뒤로 가기 포함) 닫는다. 렌더 중 이전 값과 비교하는 React 권장 방식.
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(null);
  }

  function place(slug: string): Open | null {
    const nav = navRef.current;
    const button = buttons.current.get(slug);
    if (!nav || !button) return null;
    const navRect = nav.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const width = Math.min(PANEL_MAX_WIDTH, navRect.width - GUTTER * 2);
    const min = navRect.left + GUTTER;
    const max = navRect.right - GUTTER - width;
    const left = Math.max(min, Math.min(buttonRect.left, max));
    return { slug, style: { top: navRect.bottom + 4, left, width } };
  }

  function toggle(slug: string) {
    setOpen((prev) => (prev?.slug === slug ? null : place(slug)));
  }

  function close(returnFocus: boolean) {
    if (returnFocus && open) buttons.current.get(open.slug)?.focus();
    setOpen(null);
  }

  const openSlug = open?.slug ?? null;
  // eslint-disable-next-line project/no-use-effect -- 열린 동안만 document의 바깥 클릭·스크롤·화면 크기 변화를 구독한다(DOM 이벤트 동기화)
  useEffect(() => {
    if (!openSlug) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(null);
    };
    // 페이지 스크롤·카테고리 줄 가로 스크롤(capture로 함께 받음)·크기 변화 때 버튼을 따라간다
    const onMove = () => setOpen(place(openSlug));
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("scroll", onMove, { capture: true, passive: true });
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("scroll", onMove, { capture: true });
      window.removeEventListener("resize", onMove);
    };
  }, [openSlug]);

  return (
    <nav
      ref={navRef}
      aria-labelledby="site-category-nav-label"
      className="mx-auto flex w-full max-w-5xl items-center gap-x-3 px-5"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          close(true);
        }
      }}
      onBlur={(e) => {
        // 포커스가 열린 항목(트리거 버튼 + 바로 뒤 패널, 같은 li) 밖으로 나가면 닫는다.
        // 다음 상위 버튼으로 Tab해도 닫혀서 "한 번에 하나"가 유지된다. 포커스를 붙잡지는 않는다.
        if (!open) return;
        const li = buttons.current.get(open.slug)?.parentElement;
        if (!li?.contains(e.relatedTarget as Node | null)) setOpen(null);
      }}
    >
      <span
        id="site-category-nav-label"
        className="shrink-0 text-xs font-semibold tracking-wider text-muted"
      >
        카테고리
      </span>
      <ul
        className="-mr-5 flex min-w-0 flex-1 gap-x-1 overflow-x-auto pr-5 text-sm whitespace-nowrap sm:mr-0 sm:pr-0"
      >
        {items.map((item) => {
          const active = current?.category === item.slug;
          const expanded = open?.slug === item.slug;
          const base =
            "flex min-h-11 items-center gap-1 rounded-md px-2.5 hover:bg-background sm:min-h-10";
          const tone = active || expanded ? "text-accent" : "text-muted hover:text-foreground";
          return (
            <li key={item.slug}>
              {item.tags.length === 0 ? (
                <Link
                  href={item.href}
                  aria-current={active ? "true" : undefined}
                  className={`${base} ${tone}`}
                >
                  {item.title}
                </Link>
              ) : (
                <button
                  type="button"
                  ref={(el) => {
                    if (el) buttons.current.set(item.slug, el);
                    else buttons.current.delete(item.slug);
                  }}
                  aria-expanded={expanded}
                  aria-controls={expanded ? panelId : undefined}
                  onClick={() => toggle(item.slug)}
                  className={`${base} ${tone} ${expanded ? "bg-background" : ""} ${active ? "font-semibold" : ""}`}
                >
                  {item.title}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 12 12"
                    className={`size-3 transition-transform ${expanded ? "rotate-180" : ""}`}
                  >
                    <path
                      d="M3 4.5 6 7.5 9 4.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}
              {expanded && open ? (
                <div
                  id={panelId}
                  style={open.style}
                  className="fixed z-30 rounded-lg whitespace-normal border border-line bg-background p-1.5 shadow-lg shadow-black/5"
                >
                  <ul className="text-sm">
                    {[
                      {
                        key: null,
                        label: `${item.title} 전체 글`,
                        href: item.href,
                        count: item.count,
                      },
                      ...item.tags.map((t) => ({
                        key: t.slug,
                        label: t.title,
                        href: t.href,
                        count: t.count,
                      })),
                    ].map((link, i) => {
                      const here =
                        current?.category === item.slug && current.tag === link.key;
                      return (
                        <li
                          key={link.href}
                          className={i === 0 && item.tags.length > 0 ? "mb-1 border-b border-line pb-1" : undefined}
                        >
                          <Link
                            href={link.href}
                            aria-current={here ? "true" : undefined}
                            onClick={() => setOpen(null)}
                            className={`flex min-h-11 items-center justify-between gap-3 rounded-md px-2.5 sm:min-h-9 ${
                              here
                                ? "bg-accent-soft font-semibold text-accent"
                                : "text-foreground hover:bg-surface hover:text-accent"
                            }`}
                          >
                            <span className="min-w-0 truncate">{link.label}</span>
                            <span className="shrink-0 text-xs text-muted tabular-nums">
                              {link.count}
                              <span className="sr-only">편</span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
