import { getAllPosts } from "@/lib/posts";
import { getPageItems, getTotalPages } from "@/lib/pagination";
import { PostList } from "@/app/_components/PostList";
import { Pagination } from "@/app/_components/Pagination";

/** 홈(1페이지)과 `/page/N`이 함께 쓰는 글 목록 화면. */
export function PostIndex({ page }: { page: number }) {
  const posts = getAllPosts();
  const totalPages = getTotalPages(posts.length);

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <header className="mb-10">
        <h1 className="text-4xl font-bold tracking-tight">KirKim</h1>
        <p className="mt-2 text-zinc-500">개발 공부 블로그 · 글 {posts.length}개</p>
      </header>

      <PostList posts={getPageItems(posts, page)} />
      <Pagination page={page} totalPages={totalPages} />
    </main>
  );
}
