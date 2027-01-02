import type { ReactNode } from "react";

/**
 * 글이 아닌 독립 페이지(About·Portfolio)의 공통 틀. 제목(h1)과 선택적 안내문,
 * 서버에서 렌더한 Markdown HTML 본문을 글 상세와 같은 `.post-content` 타이포그래피로 보여 준다.
 * 본문은 저장소 안 원문(content/pages)만 렌더하므로 dangerouslySetInnerHTML을 쓴다.
 */
export function StaticPage({
  title,
  notice,
  html,
}: {
  title: string;
  /** 제목 아래 강조 안내. 본문과 구분되는 보조 정보(note)로 표시한다. */
  notice?: ReactNode;
  html: string;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5">
      <article aria-labelledby="static-page-title">
        <header className="pt-10 sm:pt-14">
          <p className="text-xs font-semibold tracking-wider text-accent">PAGE</p>
          <h1
            id="static-page-title"
            className="mt-3 text-4xl leading-tight font-bold tracking-tight sm:text-5xl"
          >
            {title}
          </h1>
          {notice ? (
            <aside
              aria-label="안내"
              className="mt-6 rounded-lg border border-line bg-accent-soft px-4 py-3 text-sm leading-relaxed text-foreground break-keep"
            >
              {notice}
            </aside>
          ) : null}
        </header>
        <div
          className="post-content py-8"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </article>
    </main>
  );
}
