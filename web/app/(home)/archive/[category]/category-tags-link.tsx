import Link from "next/link";
import { getCategoryTags } from "@/lib/category-pages";
import { categoryPageHref } from "@/lib/category-href";
import { categoryTitle } from "@/lib/taxonomy";

/**
 * 홈에서 카테고리를 고른 목록 위의 "하위 태그로 보기" 진입 링크.
 * 태그 목록은 카테고리 독립 페이지(`/category/<c>`) 쪽에 있다. 홈 사이드바·탭에 태그를 섞으면
 * "고르면 가운데만 바뀐다"는 홈 안 전환 규칙이 깨지므로(태그는 다른 레이아웃으로 이동), 이동이
 * 분명한 링크 하나만 두고 하위 태그 이름을 미리 보여 준다. 태그가 없으면 그리지 않는다.
 */
export function CategoryTagsLink({ category }: { category: string }) {
  const tags = getCategoryTags(category);
  if (tags.length === 0) return null;
  return (
    <p className="pt-3 text-sm text-muted">
      <Link
        href={categoryPageHref(category)}
        className="inline-flex min-h-11 items-center gap-1 font-medium text-accent hover:underline sm:min-h-0"
      >
        {categoryTitle(category)} 하위 태그로 보기
        <span aria-hidden="true">→</span>
      </Link>
      <span className="ml-2 break-keep">
        {tags.map((t) => t.title).join(" · ")}
      </span>
    </p>
  );
}
