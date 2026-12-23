import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  categoryPagedParams,
  resolveCategoryListing,
} from "@/lib/category-pages";
import { categoryCanonicalPath, categoryPageHref } from "@/lib/category-href";
import { categoryTitle } from "@/lib/taxonomy";
import { CategoryListing } from "@/app/category/[category]/category-listing";

/** 카테고리 독립 목록 2페이지 이후. 1페이지 정식 주소는 `/category/<이름>`. */
export const dynamicParams = false;

export function generateStaticParams() {
  return categoryPagedParams();
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[category]/page/[page]">): Promise<Metadata> {
  const { category, page } = await params;
  const listing = resolveCategoryListing(category, page, 2);
  if (!listing) return {};
  return {
    title: `${categoryTitle(listing.category)} ${listing.page}페이지 · KirKim`,
    alternates: {
      canonical: categoryCanonicalPath(listing.category, listing.page),
    },
  };
}

export default async function CategoryPagedPage({
  params,
}: PageProps<"/category/[category]/page/[page]">) {
  const { category, page } = await params;
  const listing = resolveCategoryListing(category, page, 2);
  if (!listing) notFound();

  return (
    <CategoryListing
      category={listing.category}
      posts={listing.posts}
      page={listing.page}
      basePath={categoryPageHref(listing.category)}
    />
  );
}
