import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllPosts } from "@/lib/posts";
import {
  EMPTY_PAGE_PLACEHOLDER,
  getPagedSegments,
  getTotalPages,
  parsePageParam,
} from "@/lib/pagination";
import { PostListPanel } from "@/app/_components/PostListPanel";

// generateStaticParams가 만든 번호 외에는 404 (정적 export에서도 필수)
export const dynamicParams = false;

function totalPages(): number {
  return getTotalPages(getAllPosts().length);
}

/**
 * 2페이지부터만 만든다. 1페이지의 정식 주소는 홈(`/`)이라 `/page/1`은 만들지 않는다.
 *
 * 글이 한 페이지 분량 이하면 만들 페이지가 없는데, `output: "export"`는
 * 빈 배열을 빌드 오류로 처리한다. 그래서 숫자가 아닌 `"_empty"` 하나만 넘긴다.
 * - 이 값은 `parsePageParam`을 통과하지 못해 `notFound()`가 호출되고,
 *   `/page/_empty/index.html`에는 `noindex` 메타가 붙은 404 화면이 들어간다.
 * - 단, 정적 호스트(GitHub Pages 등)는 파일이 있으면 HTTP 200으로 응답하므로
 *   이 경로만은 "화면은 404, 상태 코드는 200"이다. 링크가 없는 예약 경로라 감수한다.
 * - 덕분에 `/page/1`을 포함한 모든 숫자 URL은 파일이 없어 호스트의 진짜 404(`404.html`)가 된다.
 */
export function generateStaticParams() {
  const segments = getPagedSegments(totalPages());
  if (segments.length === 0) return [{ page: EMPTY_PAGE_PLACEHOLDER }];
  return segments.map((page) => ({ page }));
}

export async function generateMetadata({
  params,
}: PageProps<"/page/[page]">): Promise<Metadata> {
  const { page: raw } = await params;
  const page = parsePageParam(raw, totalPages());
  // 자리표시(`_empty`) 등 잘못된 값은 본문이 404이므로 제목도 기본값(레이아웃)을 쓴다
  if (page === null || page < 2) return {};
  return { title: `글 목록 ${page}페이지 · KirKim` };
}

export default async function PostIndexPage({
  params,
}: PageProps<"/page/[page]">) {
  const { page: raw } = await params;
  const page = parsePageParam(raw, totalPages());
  if (page === null || page < 2) notFound();

  return (
    <PostListPanel posts={getAllPosts()} page={page} title="최근 글" basePath="/" />
  );
}
