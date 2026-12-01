/**
 * 글 destination(`/posts/<a>/<b>`)을 정적 export 기준 경로로 바꾸는 공용 규칙.
 * gen-redirects(구 URL stub)와 본문 링크 변환이 같은 결과를 내도록 한 곳에 둔다.
 */

/** `/posts/a/b/` → `["a", "b"]` (디코드되지 않은 원래 세그먼트) */
export function postSegments(destination: string): string[] {
  return destination
    .replace(/^\/posts\//, "")
    .replace(/\/+$/, "")
    .split("/");
}

/**
 * `/posts/a/b c` → `/posts/a/b%20c/`
 * - 세그먼트별 encodeURIComponent (`#`, `?`, 한글, 공백 보존)
 * - next.config의 trailingSlash:true에 맞춰 끝에 `/`
 */
export function toExportHref(destination: string): string {
  return `/posts/${postSegments(destination).map(encodeURIComponent).join("/")}/`;
}
