import { getAllPosts, getCategories } from "@/lib/posts";
import { getPageItems, getTotalPages } from "@/lib/pagination";
import { PostList } from "@/app/_components/PostList";
import { Pagination } from "@/app/_components/Pagination";
import { HomeIntro } from "@/app/_components/HomeIntro";
import { CategorySidebar } from "@/app/_components/CategorySidebar";

/**
 * 홈(1페이지)과 `/page/N`이 함께 쓰는 글 목록 화면.
 * 소개는 1페이지에만 두고, 2페이지부터는 짧은 제목으로 바로 목록을 보여 준다.
 */
export function PostIndex({ page }: { page: number }) {
  const posts = getAllPosts();
  const totalPages = getTotalPages(posts.length);
  const isFirstPage = page === 1;

  return (
    <main className="mx-auto w-full max-w-5xl px-5">
      {isFirstPage ? (
        <HomeIntro latest={posts[0]} />
      ) : (
        <header className="border-b border-line py-10">
          <p className="text-xs font-semibold tracking-wider text-accent">
            ARCHIVE
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">전체 글</h1>
        </header>
      )}

      <div className="grid gap-10 pt-8 md:grid-cols-[11rem_minmax(0,1fr)]">
        <CategorySidebar
          categories={getCategories()}
          totalPosts={posts.length}
          current={null}
        />

        <section aria-labelledby="post-list-title">
          <div className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
            <h2 id="post-list-title" className="font-semibold">
              {isFirstPage ? "최근 글" : `${page}페이지`}
            </h2>
            <p className="text-xs text-muted">최신순 · 글 {posts.length}편</p>
          </div>
          <PostList posts={getPageItems(posts, page)} />
          <Pagination page={page} totalPages={totalPages} />
        </section>
      </div>
    </main>
  );
}
