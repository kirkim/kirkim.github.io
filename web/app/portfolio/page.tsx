import type { Metadata } from "next";
import { StaticPage } from "@/app/_components/StaticPage";
import { getSitePage } from "@/lib/site-pages";

/**
 * 구 Jekyll portfolio.md를 옮긴 독립 페이지. 정적 export 결과는 out/portfolio/index.html.
 * 원문 이후 갱신이 확인되지 않은 기록이므로, 현재 이력처럼 읽히지 않게 안내문을 함께 둔다.
 */
export const metadata: Metadata = {
  title: "Portfolio · KirKim",
  alternates: { canonical: "/portfolio/" },
};

export default async function PortfolioPage() {
  const page = await getSitePage("portfolio");
  return (
    <StaticPage
      title={page.title}
      html={page.html}
      notice={
        <>
          <strong className="font-semibold">원문 기록입니다.</strong> 이전 블로그에
          게시했던 내용을 그대로 옮겼으며, 이후 바뀐 현직·이력은 반영되지 않았을 수
          있습니다.
        </>
      }
    />
  );
}
