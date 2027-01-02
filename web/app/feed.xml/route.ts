import fs from "node:fs";
import matter from "gray-matter";
import { siteConfig } from "@/lib/site-config";
import { getAllPosts, getPostBody } from "@/lib/posts";
import { renderMarkdown } from "@/lib/markdown";
import {
  FEED_ITEM_LIMIT,
  absolutizeHtml,
  buildRss,
  escapeXml,
  legacyGuid,
  parsePostDate,
  postLink,
  sortFeedItems,
  type FeedItem,
} from "@/lib/feed";

// output: "export"에서 Route Handler를 빌드 시 정적 파일(out/feed.xml)로 만들려면 필요하다
export const dynamic = "force-static";

export async function GET() {
  // 1) 날짜만으로 최신 30개를 먼저 고른 뒤, 그 글만 렌더링한다
  const candidates = getAllPosts().map((post) => {
    const { data } = matter(fs.readFileSync(post.filePath, "utf8"));
    const link = postLink(siteConfig.url, post.slugPath);
    return { post, link, pubDate: parsePostDate(data.date, post.date) };
  });
  const latest = sortFeedItems(
    candidates.map((c) => ({
      title: c.post.title,
      link: c.link,
      guid: legacyGuid(siteConfig.url, c.post.oldPath),
      pubDate: c.pubDate,
      html: "",
      categories: [...c.post.tags, c.post.category],
    })),
  ).slice(0, FEED_ITEM_LIMIT);

  const byLink = new Map(candidates.map((c) => [c.link, c.post]));
  // 2) 본문은 글 상세와 같은 파이프라인으로 렌더링한다 (원문 내용 그대로)
  const items: FeedItem[] = await Promise.all(
    latest.map(async (item) => {
      const post = byLink.get(item.link)!;
      const body = await renderMarkdown(getPostBody(post));
      const lead = post.subtitle ? `<p>${escapeXml(post.subtitle)}</p>\n` : "";
      return { ...item, html: absolutizeHtml(lead + body, siteConfig.url, item.link) };
    }),
  );

  const xml = buildRss(
    { title: siteConfig.title, description: siteConfig.description, siteUrl: siteConfig.url },
    items,
  );
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
