import Link from "next/link";
import type { PostNeighbor, PostNeighbors } from "@/lib/post-neighbors";

/**
 * 글 하단 읽기 내비: 바로 앞뒤 글(전체 글 최신순 기준)로 이동한다.
 * - 왼쪽 "← 더 오래된 글", 오른쪽 "더 최근 글 →"로 시간 방향을 레이블에 드러낸다.
 *   ("이전/다음"만 쓰면 최신순 목록 기준인지 날짜 기준인지 모호하다.)
 * - 한쪽만 있으면 그쪽만, 둘 다 없으면 nav 자체를 렌더하지 않는다(빈 랜드마크 방지).
 * - 좁은 화면은 위아래로 쌓고, sm 이상에서 두 칸으로 나눈다. 최근 글은 오른쪽 칸에 고정한다.
 */
export function PostNeighborNav({
  older,
  newer,
  className = "",
}: PostNeighbors & { className?: string }) {
  if (!older && !newer) return null;
  return (
    <nav
      aria-label="이웃 글"
      className={`mt-12 grid gap-3 border-t border-line pt-6 sm:grid-cols-2 sm:gap-4 ${className}`}
    >
      {older ? <NeighborLink post={older} direction="older" /> : null}
      {newer ? <NeighborLink post={newer} direction="newer" /> : null}
    </nav>
  );
}

function NeighborLink({
  post,
  direction,
}: {
  post: PostNeighbor;
  direction: "older" | "newer";
}) {
  const isNewer = direction === "newer";
  return (
    <Link
      href={post.href}
      className={`group block rounded-lg border border-line px-4 py-3.5 hover:border-accent hover:bg-accent-soft ${
        isNewer ? "sm:col-start-2 sm:text-right" : ""
      }`}
    >
      <span className="text-xs font-semibold text-accent">
        {isNewer ? "더 최근 글 →" : "← 더 오래된 글"}
      </span>
      <span className="mt-1.5 block text-[1.0625rem] leading-snug font-semibold tracking-tight break-keep [overflow-wrap:anywhere] group-hover:text-accent">
        {post.title}
      </span>
      <time dateTime={post.date} className="mt-1 block text-xs text-muted tabular-nums">
        {post.date}
      </time>
    </Link>
  );
}
