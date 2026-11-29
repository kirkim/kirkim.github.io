import Link from "next/link";
import { getAllPosts } from "@/lib/posts";

export default function Home() {
  const posts = getAllPosts();

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <header className="mb-10">
        <h1 className="text-4xl font-bold tracking-tight">KirKim</h1>
        <p className="mt-2 text-zinc-500">개발 공부 블로그 · 글 {posts.length}개</p>
      </header>

      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {posts.map((post) => (
          <li key={post.slugPath} className="py-4">
            <Link href={`/posts/${post.slugPath}`} className="group block">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 dark:bg-zinc-800">
                  {post.category}
                </span>
                <time>{post.date}</time>
              </div>
              <h2 className="mt-1 text-lg font-semibold tracking-tight group-hover:underline">
                {post.title}
              </h2>
              {post.subtitle ? (
                <p className="mt-0.5 text-sm text-zinc-500">{post.subtitle}</p>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
