import Link from "next/link";
import type { Post } from "@/lib/posts";
import { siteConfig } from "@/lib/site-config";

/**
 * 홈 1페이지 상단 소개(에디토리얼 저널 영역). 문안은 `siteConfig.home`에서 가져온다.
 * 오른쪽 "최근 기록"은 실제 최신 글로 채우며, 좁은 화면에서는 목록 첫 줄과 겹치므로 숨긴다.
 */
export function HomeIntro({ latest }: { latest?: Post }) {
  const { eyebrow, headline, intro } = siteConfig.home;
  return (
    <section
      aria-labelledby="home-intro-title"
      className="grid items-end gap-6 border-b border-line py-10 sm:py-14 md:grid-cols-[minmax(0,1fr)_14rem]"
    >
      <div>
        <p className="text-xs font-semibold tracking-wider text-accent">
          {eyebrow}
        </p>
        <h1
          id="home-intro-title"
          className="mt-3 text-4xl leading-tight font-bold tracking-tight break-keep sm:text-5xl"
        >
          {headline[0]}
          <br />
          <span className="text-accent">{headline[1]}</span>
        </h1>
        <p className="mt-4 max-w-xl leading-relaxed text-muted break-keep">
          {intro}
        </p>
      </div>

      {latest ? (
        <Link
          href={`/posts/${latest.slugPath}`}
          className="group hidden border-l border-line py-1 pl-4 md:block"
        >
          <span className="text-xs text-muted">최근 기록</span>
          <span className="mt-1.5 block font-semibold leading-snug text-accent break-keep group-hover:underline">
            {latest.title}
          </span>
          <time dateTime={latest.date} className="mt-1.5 block text-xs text-muted">
            {latest.date}
          </time>
        </Link>
      ) : null}
    </section>
  );
}
