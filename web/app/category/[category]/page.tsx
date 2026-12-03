import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCategories, getPostsByCategory } from "@/lib/posts";

export function generateStaticParams() {
  return getCategories().map((c) => ({ category: c.name }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  return { title: `${category} · KirKim` };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const posts = getPostsByCategory(category);
  if (posts.length === 0) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">{category}</h1>
        <p className="mt-1 text-sm text-zinc-500">글 {posts.length}개</p>
      </header>

      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {posts.map((post) => (
          <li key={post.slugPath} className="py-4">
            <Link href={`/posts/${post.slugPath}`} className="group block">
              <time className="text-xs text-zinc-500">{post.date}</time>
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
