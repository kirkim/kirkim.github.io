import { PostArticle } from "./post-article";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getAllPosts, getPostBySlug, getPostBody } from "@/lib/posts";
import { renderMarkdownWithToc } from "@/lib/markdown";
import { PostToc } from "./post-toc";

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

  const { html, toc } = await renderMarkdownWithToc(getPostBody(post));

  return (
    <PostArticle className="mx-auto w-full max-w-3xl px-5 py-12">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← 목록으로
      </Link>
      <header className="mt-6 mb-8 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <div className="text-xs uppercase tracking-wide text-zinc-500">
          {post.category} · {post.date}
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{post.title}</h1>
        {post.subtitle ? (
          <p className="mt-2 text-zinc-500">{post.subtitle}</p>
        ) : null}
      </header>
      <PostToc items={toc} />
      <div
        className="post-content"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </PostArticle>
  );
}
