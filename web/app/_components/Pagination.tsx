import Link from "next/link";
import { getPageGroup, pageHref, PAGE_GROUP_SIZE } from "@/lib/pagination";

/**
 * 글 목록 페이지 이동: 번호를 10개 단위 묶음(1~10, 11~20 …)으로 보여 주고,
 * 양끝 버튼은 한 페이지가 아니라 이전/다음 묶음의 첫 페이지로 이동한다.
 * - `basePath`는 1페이지 주소다(홈 `/`, 카테고리 `/category/c` 등). 2페이지부터 `<basePath>/page/N`.
 * - 첫/마지막 묶음에서 갈 곳이 없는 버튼은 링크 대신 비활성 텍스트로 둔다.
 * - 묶음 이동 링크에는 `rel="prev"/"next"`를 달지 않는다. 그 값은 "바로 앞/뒤 페이지"라는
 *   연속 관계를 뜻하는데, 묶음 이동은 여러 페이지를 건너뛰기 때문이다.
 * - 첫 줄 양끝에 묶음 이동 버튼, 그 아래 줄에 숫자를 가운데 정렬로 두고 넘치면 줄바꿈한다.
 * - 좁은 화면(터치)은 링크를 44px 터치 표적으로 키우고, sm 이상은 36px로 줄인다.
 */
export function Pagination({
  page,
  totalPages,
  basePath = "/",
  label = "글 목록 페이지",
}: {
  page: number;
  totalPages: number;
  basePath?: string;
  /** 페이지 이동 영역 이름(스크린 리더 랜드마크). 한 화면에 목록이 둘 이상일 때 구분한다. */
  label?: string;
}) {
  if (totalPages <= 1) return null;

  const { start, end, prevGroupPage, nextGroupPage } = getPageGroup(
    page,
    totalPages,
  );
  const prevLabel = `이전 ${PAGE_GROUP_SIZE}페이지`;
  const nextLabel = `다음 ${PAGE_GROUP_SIZE}페이지`;
  const edgeLink =
    "flex min-h-11 items-center rounded-md px-3 font-medium text-accent hover:bg-accent-soft sm:min-h-9";
  const edgeDisabled =
    "flex min-h-11 items-center px-3 text-muted opacity-40 sm:min-h-9";
  const numberBase =
    "flex min-h-11 min-w-11 items-center justify-center rounded-md px-2 tabular-nums sm:min-h-9 sm:min-w-9";

  return (
    <nav
      aria-label={label}
      className="mt-8 flex flex-wrap items-center justify-between gap-y-2 border-t border-line pt-4 text-sm"
    >
      {prevGroupPage !== null ? (
        <Link
          href={pageHref(prevGroupPage, basePath)}
          aria-label={`${prevLabel} 묶음으로 이동 (${prevGroupPage}페이지부터)`}
          className={edgeLink}
        >
          ← {prevLabel}
        </Link>
      ) : (
        <span aria-hidden="true" className={edgeDisabled}>
          ← {prevLabel}
        </span>
      )}

      <ol className="order-last flex w-full flex-wrap justify-center gap-1">
        {Array.from({ length: end - start + 1 }, (_, i) => start + i).map((item) => (
          <li key={item}>
            {item === page ? (
              <span
                aria-current="page"
                className={`${numberBase} bg-accent-soft font-semibold text-accent`}
              >
                <span className="sr-only">현재 </span>
                {item}
                <span className="sr-only">페이지</span>
              </span>
            ) : (
              <Link
                href={pageHref(item, basePath)}
                className={`${numberBase} text-muted hover:bg-surface hover:text-foreground`}
              >
                {item}
                <span className="sr-only">페이지</span>
              </Link>
            )}
          </li>
        ))}
      </ol>

      {nextGroupPage !== null ? (
        <Link
          href={pageHref(nextGroupPage, basePath)}
          aria-label={`${nextLabel} 묶음으로 이동 (${nextGroupPage}페이지부터)`}
          className={edgeLink}
        >
          {nextLabel} →
        </Link>
      ) : (
        <span aria-hidden="true" className={edgeDisabled}>
          {nextLabel} →
        </span>
      )}

      <p className="sr-only">
        전체 {totalPages}페이지 중 {page}페이지 ({start}~{end}페이지 표시 중)
      </p>
    </nav>
  );
}
