import { getAllPosts } from "@/lib/posts";
import { PostList } from "@/app/_components/PostList";

export default function Home() {
  const posts = getAllPosts();

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <header className="mb-10">
        <h1 className="text-4xl font-bold tracking-tight">KirKim</h1>
        <p className="mt-2 text-zinc-500">개발 공부 블로그 · 글 {posts.length}개</p>
      </header>

      <PostList posts={posts} />
    </main>
  );
}
