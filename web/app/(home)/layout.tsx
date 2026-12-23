import { getAllPosts, getCategories } from "@/lib/posts";
import { HomeIntro } from "@/app/_components/HomeIntro";
import {
  CategorySidebar,
  CategoryTabs,
} from "@/app/_components/CategorySidebar";

/**
 * 홈 목록 묶음(`/`, `/page/N`, `/archive/<카테고리>`, `/archive/<카테고리>/page/N`)의 공통 레이아웃.
 * 소개와 카테고리 탐색은 여기 있어서, 카테고리나 페이지를 바꿔도 다시 그려지지 않고
 * 가운데 목록(각 page.tsx)만 바뀐다. App Router는 같은 레이아웃 안 이동에서 레이아웃을 유지한다.
 * 목록 맨 위가 화면 밖이면 Next.js가 목록(첫 page 요소) 맨 위로 스크롤한다(`<Link scroll>` 기본값).
 */
export default function HomeLayout({ children }: LayoutProps<"/">) {
  const posts = getAllPosts();
  const categories = getCategories();
  return (
    <main className="mx-auto w-full max-w-5xl px-5">
      <HomeIntro latest={posts[0]} />

      <div className="grid gap-10 pt-8 md:grid-cols-[11rem_minmax(0,1fr)]">
        <CategorySidebar categories={categories} totalPosts={posts.length} />
        <div className="min-w-0">
          <CategoryTabs categories={categories} totalPosts={posts.length} />
          {children}
        </div>
      </div>
    </main>
  );
}
