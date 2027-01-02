import { PostArticle } from "./post-article";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getAllPosts, getPostBySlug, getPostBody } from "@/lib/posts";
import { renderMarkdownWithToc } from "@/lib/markdown";
import { markdownReadingMinutes } from "@/lib/reading-time";
import { categoryPageHref } from "@/lib/category-href";
import { categoryTitle } from "@/lib/taxonomy";
import { PostToc } from "./post-toc";
import { PostNeighborNav } from "./post-neighbor-nav";
import { getPostNeighbors } from "@/lib/post-neighbors";

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};
  const description = post.subtitle || `${post.category} · ${post.date}`;
  return {
    title: `${post.title} · KirKim`,
    description,
    openGraph: { title: post.title, description, type: "article" },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const body = getPostBody(post);
  const { html, toc } = await renderMarkdownWithToc(body);
  const readingMinutes = markdownReadingMinutes(body);
  const hasToc = toc.length > 0;
  const neighbors = getPostNeighbors(getAllPosts(), post.slugPath);

  // 목차는 DOM에서 본문 앞에 한 번만 둔다. 좁은 화면에서는 그 순서대로 본문 앞 상자로 보이고,
  // lg 이상에서는 같은 요소를 그리드 오른쪽 칸(헤더~본문 두 행에 걸침)에 sticky로 배치한다.
  // 목차가 없는 글은 그리드 없이 독서 폭 한 칸으로 둔다.
  return (
    <PostArticle
      className={
        hasToc
          ? "mx-auto w-full max-w-3xl px-5 pt-8 pb-16 sm:pt-12 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_13rem] lg:gap-x-12"
          : "mx-auto w-full max-w-3xl px-5 pt-8 pb-16 sm:pt-12"
      }
    >
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline sm:min-h-0"
        >
          ← 글 목록
        </Link>
        <header className="mt-5 mb-8 border-b border-line pb-7 sm:mt-7">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
            <Link
              href={categoryPageHref(post.category)}
              className="font-semibold text-accent hover:underline"
            >
              {categoryTitle(post.category)}
            </Link>
            <span aria-hidden="true" className="text-muted">
              ·
            </span>
            <time dateTime={post.date} className="text-muted tabular-nums">
              {post.date}
            </time>
            {readingMinutes ? (
              <>
                <span aria-hidden="true" className="text-muted">
                  ·
                </span>
                <span className="text-muted tabular-nums">{readingMinutes}분 읽기</span>
              </>
            ) : null}
          </div>
          <h1 className="mt-3 text-[1.875rem] leading-[1.25] font-bold tracking-tight break-keep [overflow-wrap:anywhere] sm:text-[2.25rem]">
            {post.title}
          </h1>
          {post.subtitle ? (
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted break-keep [overflow-wrap:anywhere]">
              {post.subtitle}
            </p>
          ) : null}
        </header>
      </div>
      <PostToc items={toc} />
      <div
        className="post-content min-w-0 lg:col-start-1 lg:row-start-2"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <PostNeighborNav {...neighbors} className="min-w-0 lg:col-start-1 lg:row-start-3" />
    </PostArticle>
  );
}
