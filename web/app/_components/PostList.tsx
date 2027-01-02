import Link from "next/link";
import type { Post } from "@/lib/posts";
import { categoryTitle } from "@/lib/taxonomy";

/** 글 목록(카테고리 · 날짜 · 제목 · 부제). 홈과 페이지네이션 페이지가 공유한다. */
export function PostList({ posts }: { posts: Post[] }) {
  return (
    <ul className="divide-y divide-line">
      {posts.map((post) => (
        <li key={post.slugPath}>
          <Link
            href={`/posts/${post.slugPath}`}
            className="group block py-4 sm:py-5"
          >
            <div className="flex items-center gap-2.5 text-xs text-muted">
              <span className="font-semibold text-accent">{categoryTitle(post.category)}</span>
              <time dateTime={post.date} className="tabular-nums">
                {post.date}
              </time>
            </div>
            <h3 className="mt-1.5 text-[1.0625rem] leading-snug font-semibold tracking-tight break-keep [overflow-wrap:anywhere] group-hover:text-accent">
              {post.title}
            </h3>
            {post.subtitle ? (
              <p className="mt-1 text-sm text-muted">{post.subtitle}</p>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
