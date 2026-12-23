import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FEED_ITEM_LIMIT,
  absolutizeHtml,
  buildRss,
  escapeXml,
  legacyGuid,
  parsePostDate,
  postLink,
  toRfc822,
  type FeedItem,
} from "./feed.ts";

const SITE = "https://example.com/";

function item(n: number, date: string, extra: Partial<FeedItem> = {}): FeedItem {
  return {
    title: `글 ${n}`,
    link: `https://example.com/posts/c/p${n}/`,
    guid: `https://example.com/c/2020/01/01/p${n}.html`,
    pubDate: new Date(date),
    html: `<p>본문 ${n}</p>`,
    categories: ["c"],
    ...extra,
  };
}

test("escapeXml: 특수문자 escape, 허용되지 않는 제어 문자 제거", () => {
  assert.equal(escapeXml(`a<b>&"'\u0001c`), "a&lt;b&gt;&amp;&quot;&apos;c");
  assert.equal(escapeXml("줄\n바꿈\t탭"), "줄\n바꿈\t탭");
});

test("postLink/legacyGuid: 세그먼트 인코딩 절대 URL", () => {
  assert.equal(postLink(SITE, "ios/swift/use actor"), "https://example.com/posts/ios/swift/use%20actor/");
  assert.equal(postLink(SITE, "c/한글#1"), "https://example.com/posts/c/%ED%95%9C%EA%B8%80%231/");
  assert.equal(
    legacyGuid(SITE, "/ios/2024/08/24/use_actor.html"),
    "https://example.com/ios/2024/08/24/use_actor.html",
  );
  assert.equal(legacyGuid(SITE, "/c/2021/02/21/f(2).html"), "https://example.com/c/2021/02/21/f(2).html");
});

test("parsePostDate/toRfc822: Jekyll 날짜 문자열을 UTC RFC 822로", () => {
  const d = parsePostDate("2024-08-25 02:45:51 +0900", "2024-08-25");
  assert.equal(toRfc822(d), "Sat, 24 Aug 2024 17:45:51 +0000");
  assert.equal(toRfc822(parsePostDate(undefined, "2021-02-18")), "Wed, 17 Feb 2021 15:00:00 +0000");
  assert.equal(toRfc822(parsePostDate("not a date", "2021-02-18")), "Wed, 17 Feb 2021 15:00:00 +0000");
});

test("absolutizeHtml: 루트 상대·앵커를 절대 URL로, 외부·프로토콜 상대는 유지, 복사 버튼 제거", () => {
  const page = "https://example.com/posts/c/p/";
  const html =
    `<img src="/assets/img/a.png"><a href="/posts/x/">x</a><a href="#sec">s</a>` +
    `<a href="https://other.com/">o</a><img src="//cdn.com/a.png">` +
    `<div class="code-block"><button type="button" class="code-copy-button" data-code-copy="">코드 복사</button>` +
    `<span role="status" class="code-copy-status" data-code-copy-status=""></span><pre><code>x</code></pre></div>`;
  assert.equal(
    absolutizeHtml(html, SITE, page),
    `<img src="https://example.com/assets/img/a.png"><a href="https://example.com/posts/x/">x</a>` +
      `<a href="${page}#sec">s</a><a href="https://other.com/">o</a><img src="//cdn.com/a.png">` +
      `<div class="code-block"><pre><code>x</code></pre></div>`,
  );
});

test("buildRss: 최신순 30개, 같은 날짜는 link 순, 본문·제목 escape", () => {
  const items = Array.from({ length: 35 }, (_, i) =>
    item(i, `2020-01-${String((i % 28) + 1).padStart(2, "0")}T00:00:00Z`),
  );
  items.push(item(99, "2030-01-01T00:00:00Z", { title: "A & <B>", html: `<p a="1">x</p>` }));
  const xml = buildRss({ title: "T&T", description: "d", siteUrl: SITE }, items);

  assert.ok(xml.startsWith(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"`));
  assert.equal((xml.match(/<item>/g) ?? []).length, FEED_ITEM_LIMIT);
  assert.match(xml, /<title>T&amp;T<\/title>/);
  assert.match(xml, /<atom:link href="https:\/\/example.com\/feed.xml" rel="self"/);
  assert.match(xml, /<pubDate>Tue, 01 Jan 2030 00:00:00 \+0000<\/pubDate>\n {4}<lastBuildDate>/);

  const titles = [...xml.matchAll(/<item>\n {6}<title>([^<]*)<\/title>/g)].map((m) => m[1]);
  assert.equal(titles[0], "A &amp; &lt;B&gt;");
  assert.match(xml, /<description>&lt;p a=&quot;1&quot;&gt;x&lt;\/p&gt;<\/description>/);
  assert.deepEqual(titles.slice(1, 3), ["글 27", "글 26"]);
  // 같은 2020-01-07(i=6, 34)은 link 문자열 순: ".../p34/" < ".../p6/"
  assert.deepEqual(titles.slice(22, 24), ["글 34", "글 6"]);
  // 2020-01-01~03 글은 30개 밖
  assert.ok(!titles.includes("글 0") && !titles.includes("글 28"));
});

test("buildRss: 글이 없어도 유효한 채널", () => {
  const xml = buildRss({ title: "T", description: "d", siteUrl: SITE }, []);
  assert.match(xml, /<pubDate>Thu, 01 Jan 1970 00:00:00 \+0000<\/pubDate>/);
  assert.ok(!xml.includes("<item>"));
});
