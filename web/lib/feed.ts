/**
 * RSS 2.0 피드(`/feed.xml`) 조립 규칙. 구 Jekyll `feed.xml` 계약을 그대로 잇는다.
 * - 최신 30개, 본문 전체 HTML을 escape해 `<description>`에 넣는다.
 * - `<guid>`는 구 Jekyll 글 URL(절대 주소)을 유지한다. 구독기는 guid로 글을 구별하므로,
 *   guid가 바뀌면 이미 읽은 30개가 새 글로 다시 뜬다. 구 URL은 리다이렉트 stub로 계속 열린다.
 * - `<link>`는 새 글 주소(`toExportHref`)를 절대 URL로 쓴다.
 * 파일 읽기·Markdown 렌더링은 route 쪽에서 하고, 여기엔 테스트 가능한 순수 함수만 둔다.
 */
import { toExportHref } from "./post-url.ts";

/** 구 `feed.xml`의 `limit:30`과 같다 */
export const FEED_ITEM_LIMIT = 30;

export interface FeedChannel {
  title: string;
  description: string;
  /** 사이트 절대 주소. 끝 `/`는 있어도 없어도 된다. */
  siteUrl: string;
}

export interface FeedItem {
  title: string;
  /** 새 글 절대 주소 */
  link: string;
  /** 구 Jekyll 글 절대 주소 (guid) */
  guid: string;
  pubDate: Date;
  /** 절대 URL로 바꾼 본문 HTML (escape 전) */
  html: string;
  /** tags 뒤에 category (구 피드와 같은 순서) */
  categories: string[];
}

/** XML 텍스트·속성 escape. XML 1.0에서 허용되지 않는 제어 문자는 지운다. */
export function escapeXml(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function trimSiteUrl(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}

/** `/posts/<slugPath>` → 새 글 절대 주소 (세그먼트 인코딩 + trailing slash) */
export function postLink(siteUrl: string, slugPath: string): string {
  return trimSiteUrl(siteUrl) + toExportHref(`/posts/${slugPath}`);
}

/** 구 Jekyll 경로(`/ios/2024/08/24/use_actor.html`) → 절대 guid. 세그먼트만 인코딩한다. */
export function legacyGuid(siteUrl: string, oldPath: string): string {
  const encoded = oldPath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return trimSiteUrl(siteUrl) + encoded;
}

/**
 * front matter `date`(예: `2024-08-25 02:45:51 +0900` 또는 YAML Date)를 Date로.
 * 실패하면 파일명 날짜(YYYY-MM-DD)의 KST 자정으로 둔다.
 */
export function parsePostDate(fmDate: unknown, fallbackYmd: string): Date {
  if (fmDate instanceof Date && !Number.isNaN(fmDate.valueOf())) return fmDate;
  if (typeof fmDate === "string") {
    const parsed = new Date(fmDate);
    if (!Number.isNaN(parsed.valueOf())) return parsed;
  }
  return new Date(`${fallbackYmd}T00:00:00+09:00`);
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** RFC 822 날짜(UTC). 구 Jekyll `date_to_rfc822` 출력 형식(`+0000`)과 같다. */
export function toRfc822(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${DAYS[d.getUTCDay()]}, ${p(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} ` +
    `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} +0000`
  );
}

/**
 * 구독기는 글 주소 밖에서 본문을 보여 주므로 루트 상대 주소(`/assets/...`, 새 글 링크)와
 * 같은 글 앵커(`#id`)를 절대 URL로 바꾼다. `//host` 같은 프로토콜 상대 주소는 그대로 둔다.
 * 코드 복사 버튼·상태 영역은 스크립트가 없는 구독기에서 의미가 없어 뺀다.
 */
export function absolutizeHtml(html: string, siteUrl: string, pageUrl: string): string {
  const base = trimSiteUrl(siteUrl);
  return html
    .replace(/<button\b[^>]*\bdata-code-copy(?:=""|\b)[^>]*>[\s\S]*?<\/button>/g, "")
    .replace(/<span\b[^>]*\bdata-code-copy-status(?:=""|\b)[^>]*>[\s\S]*?<\/span>/g, "")
    .replace(/(\s(?:src|href|poster)=)(["'])\/(?!\/)/g, `$1$2${base}/`)
    .replace(/(\shref=)(["'])#/g, `$1$2${pageUrl}#`);
}

/** pubDate 내림차순, 같으면 link 오름차순(빌드마다 같은 순서) */
export function sortFeedItems(items: FeedItem[]): FeedItem[] {
  return [...items].sort((a, b) => {
    const diff = b.pubDate.valueOf() - a.pubDate.valueOf();
    if (diff !== 0) return diff;
    return a.link < b.link ? -1 : a.link > b.link ? 1 : 0;
  });
}

export function buildRss(channel: FeedChannel, items: FeedItem[]): string {
  const site = trimSiteUrl(channel.siteUrl);
  const sorted = sortFeedItems(items).slice(0, FEED_ITEM_LIMIT);
  // 빌드 시각 대신 최신 글 날짜: 같은 글 목록이면 같은 파일이 나온다
  const latest = sorted[0]?.pubDate ?? new Date(0);
  const lines = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">`,
    `  <channel>`,
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    `    <link>${escapeXml(`${site}/`)}</link>`,
    `    <atom:link href="${escapeXml(`${site}/feed.xml`)}" rel="self" type="application/rss+xml"/>`,
    `    <pubDate>${toRfc822(latest)}</pubDate>`,
    `    <lastBuildDate>${toRfc822(latest)}</lastBuildDate>`,
    `    <generator>Next.js</generator>`,
  ];
  for (const item of sorted) {
    lines.push(
      `    <item>`,
      `      <title>${escapeXml(item.title)}</title>`,
      `      <description>${escapeXml(item.html)}</description>`,
      `      <pubDate>${toRfc822(item.pubDate)}</pubDate>`,
      `      <link>${escapeXml(item.link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>`,
      ...item.categories.map((c) => `      <category>${escapeXml(c)}</category>`),
      `    </item>`,
    );
  }
  lines.push(`  </channel>`, `</rss>`, ``);
  return lines.join("\n");
}
