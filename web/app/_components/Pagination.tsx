import Link from "next/link";
import { pageHref } from "@/lib/pagination";

/** 이전/다음 페이지 이동. 갈 곳이 없는 쪽은 링크 대신 비활성 텍스트로 둔다. */
export function Pagination({
  page,
  totalPages,
}: {
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const hasPrev = page > 1;
  const hasNext = page < totalPages;
  const linkClass =
    "rounded-md px-3 py-2 font-medium text-accent hover:bg-accent-soft";
  const disabledClass = "px-3 py-2 text-muted opacity-40";

  return (
    <nav
      aria-label="글 목록 페이지"
      className="mt-8 flex items-center justify-between border-t border-line pt-4 text-sm"
    >
      {hasPrev ? (
        <Link href={pageHref(page - 1)} rel="prev" className={linkClass}>
          ← 이전 페이지
        </Link>
      ) : (
        <span aria-hidden="true" className={disabledClass}>
          ← 이전 페이지
        </span>
      )}

      <p className="text-muted tabular-nums">
        <span className="sr-only">현재 </span>
        {page} / {totalPages}
        <span className="sr-only"> 페이지</span>
      </p>

      {hasNext ? (
        <Link href={pageHref(page + 1)} rel="next" className={linkClass}>
          다음 페이지 →
        </Link>
      ) : (
        <span aria-hidden="true" className={disabledClass}>
          다음 페이지 →
        </span>
      )}
    </nav>
  );
}
