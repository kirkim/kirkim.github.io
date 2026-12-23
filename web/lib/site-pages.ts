import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { renderMarkdown } from "./markdown.ts";

/**
 * 글(content/posts)과 별개인 독립 페이지(About·Portfolio) 로더.
 * 원문은 `content/pages/<slug>.md`이고, 구 Jekyll 루트의 about.md·portfolio.md를
 * front matter까지 그대로 옮겼다. 메뉴 순서는 원문 front matter의 `order`를 따른다.
 */
const PAGES_DIR = path.join(process.cwd(), "content", "pages");

/** 이 순서와 무관하게 실제 메뉴 순서는 front matter `order`로 정한다. */
export const SITE_PAGE_SLUGS = ["about", "portfolio"] as const;
export type SitePageSlug = (typeof SITE_PAGE_SLUGS)[number];

export interface SitePageLink {
  slug: SitePageSlug;
  title: string;
  /** trailingSlash 설정과 같은 모양의 정적 경로, 예: /about/ */
  href: string;
}

export interface SitePage extends SitePageLink {
  html: string;
}

const HTML_COMMENT = /<!--[\s\S]*?(?:-->|$)/g;

/**
 * 원문의 HTML 주석(<!-- ... -->)을 지운다. 주석은 화면에 안 보여도 rehype-raw를 거치면
 * 정적 HTML 소스에 그대로 남아 누구나 볼 수 있으므로, 렌더 전에 원문 단계에서 뺀다.
 * 닫히지 않은 주석은 문서 끝까지 숨겨진 내용으로 보고 함께 지운다.
 */
export function stripHtmlComments(raw: string): string {
  return raw.replace(HTML_COMMENT, "");
}

function readSource(slug: SitePageSlug) {
  const file = fs.readFileSync(path.join(PAGES_DIR, `${slug}.md`), "utf8");
  const { data, content } = matter(file);
  const title =
    typeof data.title === "string" && data.title.trim() ? data.title.trim() : slug;
  const order = typeof data.order === "number" ? data.order : Number.MAX_SAFE_INTEGER;
  return { title, order, content };
}

/** 헤더 메뉴용 목록. 원문 Jekyll 메뉴와 같은 `order` 오름차순. */
export function getSitePageLinks(): SitePageLink[] {
  return SITE_PAGE_SLUGS.map((slug) => ({ slug, ...readSource(slug) }))
    .sort((a, b) => a.order - b.order)
    .map(({ slug, title }) => ({ slug, title, href: `/${slug}/` }));
}

/**
 * 구 Jekyll 주소 → 새 정적 경로. Jekyll은 permalink 설정 없이 루트의 about.md를 `/about.html`로
 * 게시했으므로(라이브에서 200 확인), 같은 규칙으로 옛 주소를 만들고 gen-redirects가 stub를 쓴다.
 */
export function getSitePageRedirects(): { source: string; destination: string }[] {
  return SITE_PAGE_SLUGS.map((slug) => ({
    source: `/${slug}.html`,
    destination: `/${slug}/`,
  }));
}

/** 페이지 본문. 글과 같은 Markdown 렌더러(renderMarkdown)를 그대로 쓴다. */
export async function getSitePage(slug: SitePageSlug): Promise<SitePage> {
  const { title, content } = readSource(slug);
  const html = await renderMarkdown(stripHtmlComments(content));
  return { slug, title, href: `/${slug}/`, html };
}
