import Link from "next/link";
import type { Post } from "@/lib/posts";

/** 글 목록(카테고리 배지 · 날짜 · 제목 · 부제). 홈과 페이지네이션 페이지가 공유한다. */
export function PostList({ posts }: { posts: Post[] }) {
  return (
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
  );
}
