import type { Post } from "@/lib/posts";
import { PostListPanel } from "@/app/_components/PostListPanel";

/** 카테고리 독립 목록 화면 틀. 1페이지와 `/page/N`이 함께 쓴다. */
export function CategoryListing({
  category,
  posts,
  page,
  basePath,
}: {
  category: string;
  posts: Post[];
  page: number;
  basePath: string;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <p className="mb-2 text-xs font-semibold tracking-wider text-accent">
        CATEGORY
      </p>
      <PostListPanel
        posts={posts}
        page={page}
        title={category}
        basePath={basePath}
        headingLevel="h1"
      />
    </main>
  );
}
