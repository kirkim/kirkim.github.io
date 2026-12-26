import type { Metadata } from "next";
import { Suspense } from "react";
import { getSearchEntries } from "@/lib/search-index";
import { SearchClient, SearchFallback } from "@/app/search/search-client";

/**
 * 글 검색 `/search/` (정적 export, 외부 검색 서비스 없음).
 *
 * 데이터를 두 단계로 나눈 이유(번들·페이지 크기):
 * - 요약(제목·부제·카테고리·태그·날짜, 165편 수십 KB)은 서버에서 읽어 props로 넘긴다.
 *   페이지가 열리자마자 바로 검색할 수 있다.
 * - 본문 평문(코드 블록 제외)은 수백 KB라 HTML/RSC 페이로드에 넣으면 검색하지 않는 방문자도
 *   매번 받게 된다. 그래서 `/search-index.json` 정적 파일로 분리하고, 검색창에 포커스하거나
 *   입력하는 순간 한 번만 불러온다(이벤트 핸들러에서 fetch → useEffect 없음).
 *
 * `?q=` 검색어를 읽기 위해 SearchClient가 useSearchParams를 쓰므로 Suspense로 감싼다.
 * (정적 HTML에는 fallback 입력창이 들어가고, 브라우저에서 실제 검색 UI로 바뀐다.)
 */
export const metadata: Metadata = {
  title: "검색 · KirKim",
  description: "제목·부제·카테고리·태그와 본문으로 글을 찾습니다.",
  alternates: { canonical: "/search/" },
};

export default function SearchPage() {
  const entries = getSearchEntries();
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <p className="mb-2 text-xs font-semibold tracking-wider text-accent">
        SEARCH
      </p>
      <h1 className="text-3xl font-bold tracking-tight break-keep">글 검색</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted break-keep">
        제목·부제·카테고리·태그와 본문에서 찾습니다(코드 블록·이미지·링크 주소는
        제외). 여러 단어는 모두 포함한 글만 보여 줍니다. 검색은 브라우저의 JavaScript로
        동작합니다.
      </p>
      <Suspense fallback={<SearchFallback total={entries.length} />}>
        <SearchClient entries={entries} />
      </Suspense>
    </main>
  );
}
