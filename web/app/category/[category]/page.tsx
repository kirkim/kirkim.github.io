import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryParams, resolveCategoryListing } from "@/lib/category-pages";
import { categoryCanonicalPath, categoryPageHref } from "@/lib/category-href";
import { categoryTitle } from "@/lib/taxonomy";
import { CategoryListing } from "@/app/category/[category]/category-listing";

/** 상단 네비게이션에서 들어오는 카테고리 독립 목록 1페이지. 2페이지부터 `/category/<이름>/page/N`. */
export const dynamicParams = false;

export function generateStaticParams() {
  return categoryParams();
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[category]">): Promise<Metadata> {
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

export default async function CategoryPage({
  params,
}: PageProps<"/category/[category]">) {
  const { category } = await params;
  const listing = resolveCategoryListing(category, "1");
  if (!listing) notFound();

  return (
    <CategoryListing
      category={listing.category}
      posts={listing.posts}
      page={1}
      basePath={categoryPageHref(listing.category)}
    />
  );
}
