import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryParams, resolveCategoryListing } from "@/lib/category-pages";
import { categoryCanonicalPath, homeCategoryHref } from "@/lib/category-href";
import { categoryTitle } from "@/lib/taxonomy";
import { PostListPanel } from "@/app/_components/PostListPanel";
import { CategoryTagsLink } from "@/app/(home)/archive/[category]/category-tags-link";

/**
 * 홈에서 카테고리를 고른 화면. 소개·사이드바는 홈 레이아웃이 유지하고 여기서는 가운데 목록만 그린다.
 * 상단 네비게이션의 독립 목록(`/category/<이름>`)과 같은 글을 보여 주는 다른 진입점이다.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return categoryParams();
}

export async function generateMetadata({
  params,
}: PageProps<"/archive/[category]">): Promise<Metadata> {
  const { category } = await params;
  const listing = resolveCategoryListing(category, "1");
  if (!listing) return {};
  return {
    title: `${categoryTitle(listing.category)} · KirKim`,
    alternates: {
      canonical: categoryCanonicalPath(listing.category, listing.page),
    },
  };
}

export default async function HomeCategoryPage({
  params,
}: PageProps<"/archive/[category]">) {
  const { category } = await params;
  const listing = resolveCategoryListing(category, "1");
  if (!listing) notFound();

  return (
    <PostListPanel
      posts={listing.posts}
      page={1}
      title={categoryTitle(listing.category)}
      basePath={homeCategoryHref(listing.category)}
      beforeList={<CategoryTagsLink category={listing.category} />}
    />
  );
}
