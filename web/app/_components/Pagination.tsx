import Link from "next/link";
import { pageHref } from "@/lib/pagination";

/**
 * 글 목록 페이지 이동: 이전/다음 버튼과 숫자 페이지 링크.
 * - `basePath`는 1페이지 주소다(홈 `/`, 카테고리 `/category/c` 등). 2페이지부터 `<basePath>/page/N`.
 * - 갈 곳이 없는 이전/다음은 링크 대신 비활성 텍스트로 둔다.
 * - 숫자는 생략 없이 전부 링크로 둔다. 어느 페이지든 한 번에 고를 수 있어야 하고,
 *   지금 규모(홈 17페이지)는 줄바꿈으로 충분히 담긴다. 페이지가 아주 많아지면 그때 접기를 검토한다.
 * - 첫 줄 양끝에 이전/다음, 그 아래 줄에 숫자를 가운데 정렬로 두고 넘치면 줄바꿈한다.
 *   (17개 번호와 이전/다음을 한 줄에 넣으면 데스크톱 목록 폭도 넘친다.)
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

  const hasPrev = page > 1;
  const hasNext = page < totalPages;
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
      {hasPrev ? (
        <Link href={pageHref(page - 1, basePath)} rel="prev" className={edgeLink}>
          ← 이전 페이지
        </Link>
      ) : (
        <span aria-hidden="true" className={edgeDisabled}>
          ← 이전 페이지
        </span>
      )}

      <ol className="order-last flex w-full flex-wrap justify-center gap-1">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((item) => (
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

      {hasNext ? (
        <Link href={pageHref(page + 1, basePath)} rel="next" className={edgeLink}>
          다음 페이지 →
        </Link>
      ) : (
        <span aria-hidden="true" className={edgeDisabled}>
          다음 페이지 →
        </span>
      )}

      <p className="sr-only">
        전체 {totalPages}페이지 중 {page}페이지
      </p>
    </nav>
  );
}
