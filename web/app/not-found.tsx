import type { Metadata } from "next";
import Link from "next/link";

/**
 * 사이트 전역 404 화면. 정적 export(`output: "export"`)에서는 루트의 이 파일이
 * `out/404.html`로 만들어지고, GitHub Pages는 없는 경로에 이 파일을 404 상태로 돌려준다.
 * 루트 레이아웃 안에서 렌더되므로 공통 헤더·푸터와 디자인 토큰을 그대로 쓴다.
 * (Next.js가 noindex robots 메타를 자동으로 넣는다.)
 */
export const metadata: Metadata = {
  title: "페이지를 찾을 수 없습니다 · KirKim",
};

const linkBase =
  "inline-flex min-h-11 items-center justify-center rounded-md border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:py-16">
      <p className="text-xs font-semibold tracking-wider text-accent">404</p>
      <h1 className="mt-3 text-3xl leading-tight font-bold tracking-tight break-keep sm:text-4xl">
        페이지를 찾을 수 없습니다
      </h1>
      <p className="mt-4 max-w-xl leading-relaxed text-muted break-keep">
        주소가 바뀌었거나 없는 페이지입니다. 홈에서 다시 둘러보거나 글을 검색해
        보세요.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/"
          className={`${linkBase} border-accent bg-accent-soft text-accent hover:bg-surface`}
        >
          홈으로
        </Link>
        <Link
          href="/search/"
          className={`${linkBase} border-line bg-surface text-foreground hover:border-accent hover:text-accent`}
        >
          글 검색
        </Link>
      </div>
    </main>
  );
}
