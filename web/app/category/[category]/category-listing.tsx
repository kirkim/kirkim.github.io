import Link from "next/link";
import { getPostsByCategory, type Post } from "@/lib/posts";
import { getCategoryTags } from "@/lib/category-pages";
import { categoryPageHref } from "@/lib/category-href";
import { categoryTitle, tagTitle } from "@/lib/taxonomy";
import { PostListPanel } from "@/app/_components/PostListPanel";
import { CategoryTagNav } from "@/app/category/[category]/category-tag-nav";

/**
 * 카테고리 독립 목록 화면 틀. 카테고리 목록(`/category/<c>`)과 그 안 태그 목록
 * (`/category/<c>/<tag>`)이 각각의 `/page/N`과 함께 쓴다.
 * 제목 줄 아래·글 목록 위에 하위 태그 탐색을 두고, 아래 목록·페이지 이동은 홈과 같은 `PostListPanel`이다.
 */
export function CategoryListing({
  category,
  tag = null,
  posts,
  page,
  basePath,
}: {
  category: string;
  /** 태그 목록이면 태그 slug. 카테고리 전체면 null. */
  tag?: string | null;
  /** 이 목록(카테고리 전체 또는 태그)의 페이지로 자르기 전 글 */
  posts: Post[];
  page: number;
  /** 이 목록 1페이지 주소 */
  basePath: string;
}) {
  const title = categoryTitle(category);
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <p className="mb-2 text-xs font-semibold tracking-wider text-accent">
        {tag === null ? (
          "CATEGORY"
        ) : (
          <>
            CATEGORY ·{" "}
            <Link
              href={categoryPageHref(category)}
              className="underline-offset-2 hover:underline"
            >
              {title}
            </Link>
          </>
        )}
      </p>
      <PostListPanel
        posts={posts}
        page={page}
        title={tag === null ? title : tagTitle(category, tag)}
        basePath={basePath}
        headingLevel="h1"
        beforeList={
          <CategoryTagNav
            category={category}
            categoryCount={getPostsByCategory(category).length}
            tags={getCategoryTags(category)}
            activeTag={tag}
          />
        }
      />
    </main>
  );
}
