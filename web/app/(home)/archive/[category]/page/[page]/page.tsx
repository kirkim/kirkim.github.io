import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  categoryPagedParams,
  resolveCategoryListing,
} from "@/lib/category-pages";
import { categoryCanonicalPath, homeCategoryHref } from "@/lib/category-href";
import { categoryTitle } from "@/lib/taxonomy";
import { PostListPanel } from "@/app/_components/PostListPanel";
import { CategoryTagsLink } from "@/app/(home)/archive/[category]/category-tags-link";

/** 홈 카테고리 목록의 2페이지 이후. 1페이지 정식 주소는 `/archive/<이름>`. */
export const dynamicParams = false;

export function generateStaticParams() {
  return categoryPagedParams();
}

export async function generateMetadata({
  params,
}: PageProps<"/archive/[category]/page/[page]">): Promise<Metadata> {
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

export default async function HomeCategoryPagedPage({
  params,
}: PageProps<"/archive/[category]/page/[page]">) {
  const { category, page } = await params;
  const listing = resolveCategoryListing(category, page, 2);
  if (!listing) notFound();

  return (
    <PostListPanel
      posts={listing.posts}
      page={listing.page}
      title={categoryTitle(listing.category)}
      basePath={homeCategoryHref(listing.category)}
      beforeList={<CategoryTagsLink category={listing.category} />}
    />
  );
}
