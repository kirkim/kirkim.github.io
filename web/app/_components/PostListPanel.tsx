import type { ReactNode } from "react";
import type { Post } from "@/lib/posts";
import { getPageItems, getTotalPages } from "@/lib/pagination";
import { PostList } from "@/app/_components/PostList";
import { Pagination } from "@/app/_components/Pagination";

/**
 * 제목 · 글 수 · 글 목록 · 페이지 이동을 묶은 목록 패널.
 * 홈 가운데 목록(모든 글/카테고리별)과 상단 카테고리 독립 페이지가 함께 쓴다.
 * `posts`는 페이지로 자르기 전 전체 목록이고, `basePath`는 이 목록 1페이지의 주소다.
 */
export function PostListPanel({
  posts,
  page,
  title,
  basePath,
  headingLevel = "h2",
  beforeList,
}: {
  posts: Post[];
  page: number;
  title: string;
  basePath: string;
  /** 홈에서는 소개의 h1 아래라 h2, 독립 페이지에서는 h1을 쓴다. */
  headingLevel?: "h1" | "h2";
  /** 제목 줄과 글 목록 사이에 넣을 내용(카테고리 독립 페이지의 하위 태그 탐색). 홈은 쓰지 않는다. */
  beforeList?: ReactNode;
}) {
  const Heading = headingLevel;
  const headingId = "post-list-title";
  return (
    <section aria-labelledby={headingId}>
      <div className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
        <Heading
          id={headingId}
          className={
            headingLevel === "h1"
              ? "text-3xl font-bold tracking-tight"
              : "font-semibold"
          }
        >
          {title}
          {page > 1 ? (
            <span className="font-normal text-muted"> · {page}페이지</span>
          ) : null}
        </Heading>
        <p className="shrink-0 text-xs text-muted">최신순 · 글 {posts.length}편</p>
      </div>
      {beforeList}
      <PostList posts={getPageItems(posts, page)} />
      <Pagination
        page={page}
        totalPages={getTotalPages(posts.length)}
        basePath={basePath}
      />
    </section>
  );
}
