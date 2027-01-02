import { getBodyIndex } from "@/lib/search-index";

/**
 * 본문 검색 색인. `output: "export"`에서는 GET 라우트 핸들러가 빌드 때 정적 파일
 * (`out/search-index.json`)로 만들어진다. 정적 export에서 반드시 `force-static`을 명시해야 한다.
 * `/search/` 페이지 HTML에 넣지 않고 분리한 이유는 app/search/page.tsx 상단 주석 참고.
 */
export const dynamic = "force-static";

export function GET() {
  return Response.json(getBodyIndex());
}
