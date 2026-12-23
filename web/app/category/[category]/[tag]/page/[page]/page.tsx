import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  categoryTagPagedParams,
  resolveCategoryTagListing,
} from "@/lib/category-pages";
import {
  categoryTagCanonicalPath,
  categoryTagHref,
  categoryTitle,
} from "@/lib/taxonomy";
import { CategoryListing } from "@/app/category/[category]/category-listing";

/** 카테고리 안 태그 목록 2페이지 이후. 1페이지 정식 주소는 `/category/<카테고리>/<태그>`. */
export const dynamicParams = false;

export function generateStaticParams() {
  return categoryTagPagedParams();
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[category]/[tag]/page/[page]">): Promise<Metadata> {
  const { category, tag, page } = await params;
  const listing = resolveCategoryTagListing(category, tag, page, 2);
  if (!listing) return {};
  return {
    title: `${listing.tag.title} ${listing.page}페이지 · ${categoryTitle(listing.category)} · KirKim`,
    alternates: {
      canonical: categoryTagCanonicalPath(
        listing.category,
        listing.tag.slug,
        listing.page,
      ),
    },
  };
}

export default async function CategoryTagPagedPage({
  params,
}: PageProps<"/category/[category]/[tag]/page/[page]">) {
  const { category, tag, page } = await params;
  const listing = resolveCategoryTagListing(category, tag, page, 2);
  if (!listing) notFound();

  return (
    <CategoryListing
      category={listing.category}
      tag={listing.tag.slug}
      posts={listing.posts}
      page={listing.page}
      basePath={categoryTagHref(listing.category, listing.tag.slug)}
    />
  );
}
