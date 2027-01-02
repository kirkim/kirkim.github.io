import { test } from "node:test";
import assert from "node:assert/strict";
import { absoluteUrl, buildSitemap, sitemapPaths } from "./sitemap.ts";

const input = {
  siteUrl: "https://example.com/",
  posts: [
    { slugPath: "ios/swift/use_actor" },
    { slugPath: "c/a b#c?d&e" },
    { slugPath: "js/한글" },
  ],
  categories: [{ name: "ios" }, { name: "a b" }],
  sitePages: [{ href: "/about/" }, { href: "/portfolio/" }],
  categoryTags: [
    { category: "ios", tag: "swift" },
    { category: "a b", tag: "c#d&e" },
    { category: "ios", tag: "한글" },
  ],
};

const empty = { posts: [], categories: [], sitePages: [], categoryTags: [] };

test("absoluteUrl: 끝 슬래시를 중복하지 않는다", () => {
  assert.equal(absoluteUrl("https://example.com/", "/x/"), "https://example.com/x/");
  assert.equal(absoluteUrl("https://example.com", "/"), "https://example.com/");
});

test("sitemapPaths: 홈·독립 페이지·카테고리 1페이지·태그 1페이지·글만, 정적 export 경로(끝 슬래시) 그대로", () => {
  assert.deepEqual(sitemapPaths(input), [
    "/",
    "/about/",
    "/portfolio/",
    "/category/ios/",
    "/category/a%20b/",
    "/category/ios/swift/",
    "/category/a%20b/c%23d%26e/",
    "/category/ios/%ED%95%9C%EA%B8%80/",
    "/posts/ios/swift/use_actor/",
    "/posts/c/a%20b%23c%3Fd%26e/",
    "/posts/js/%ED%95%9C%EA%B8%80/",
  ]);
});

test("sitemapPaths: archive·페이지네이션·구 .html·검색 경로를 만들지 않는다", () => {
  for (const p of sitemapPaths(input)) {
    assert.doesNotMatch(p, /^\/archive\//);
    assert.doesNotMatch(p, /\/page\/\d+/);
    assert.doesNotMatch(p, /\.html$/);
    assert.doesNotMatch(p, /^\/search\//);
  }
});

test("sitemapPaths: 중복을 제거한다", () => {
  const dup = {
    posts: [{ slugPath: "a/b" }, { slugPath: "a/b" }],
    categories: [{ name: "a" }, { name: "a" }],
    sitePages: [{ href: "/about/" }, { href: "/about/" }],
    categoryTags: [
      { category: "a", tag: "t" },
      { category: "a", tag: "t" },
    ],
  };
  assert.deepEqual(sitemapPaths(dup), ["/", "/about/", "/category/a/", "/category/a/t/", "/posts/a/b/"]);
});

test("sitemapPaths: 같은 태그 이름도 카테고리가 다르면 별개 주소다", () => {
  const same = { ...empty, categoryTags: [{ category: "c", tag: "etc" }, { category: "js", tag: "etc" }] };
  assert.deepEqual(sitemapPaths(same), ["/", "/category/c/etc/", "/category/js/etc/"]);
});

test("buildSitemap: 절대 URL만, lastmod 등은 넣지 않고 XML 특수문자가 남지 않는다", () => {
  const entries = buildSitemap(input);
  assert.equal(entries.length, 11);
  for (const e of entries) {
    assert.deepEqual(Object.keys(e), ["url"]);
    assert.match(e.url, /^https:\/\/example\.com\//);
    // Next의 sitemap 직렬화는 <loc>을 escape하지 않으므로 URL 자체에 &<>" 가 없어야 한다(' 는 요소 텍스트에서 허용)
    assert.doesNotMatch(e.url, /[&<>"]/);
  }
});
