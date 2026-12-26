import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  categoryTagParams,
  resolveCategoryTagListing,
} from "@/lib/category-pages";
import {
  categoryTagCanonicalPath,
  categoryTagHref,
  categoryTitle,
} from "@/lib/taxonomy";
import { CategoryListing } from "@/app/category/[category]/category-listing";

/**
 * 카테고리 안 하위 태그 목록 1페이지(`/category/<카테고리>/<태그>`). 2페이지부터 `…/page/N`.
 * 태그 slug는 카테고리 안에서만 의미가 있어(c의 `etc` ≠ etc 카테고리) 주소도 카테고리 아래에 둔다.
 * 정적 세그먼트 `page`(카테고리 페이지네이션)가 `[tag]`보다 우선하므로 `page` 태그는 만들지 않는다.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return categoryTagParams();
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[category]/[tag]">): Promise<Metadata> {
  const { category, tag } = await params;
  const listing = resolveCategoryTagListing(category, tag, "1");
  if (!listing) return {};
  return {
    title: `${listing.tag.title} · ${categoryTitle(listing.category)} · KirKim`,
    alternates: {
      canonical: categoryTagCanonicalPath(listing.category, listing.tag.slug, 1),
    },
  };
}

export default async function CategoryTagPage({
  params,
}: PageProps<"/category/[category]/[tag]">) {
  const { category, tag } = await params;
  const listing = resolveCategoryTagListing(category, tag, "1");
  if (!listing) notFound();

  return (
    <CategoryListing
      category={listing.category}
      tag={listing.tag.slug}
      posts={listing.posts}
      page={1}
      basePath={categoryTagHref(listing.category, listing.tag.slug)}
    />
  );
}
