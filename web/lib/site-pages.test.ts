// 독립 페이지(About·Portfolio) 회귀 테스트: 메뉴 순서, 원문 보존, 숨긴 주석 비노출
import test from "node:test";
import assert from "node:assert/strict";
import {
  getSitePage,
  getSitePageLinks,
  getSitePageRedirects,
  stripHtmlComments,
} from "./site-pages.ts";

test("메뉴는 원문 front matter order(Portfolio 1, About 2)를 따르고 trailing slash 경로를 쓴다", () => {
  assert.deepEqual(getSitePageLinks(), [
    { slug: "portfolio", title: "Portfolio", href: "/portfolio/" },
    { slug: "about", title: "About", href: "/about/" },
  ]);
});

test("HTML 주석은 닫히지 않았더라도 렌더 전에 지운다", () => {
  assert.equal(stripHtmlComments("a<!-- x -->b<!-- y"), "ab");
  assert.equal(stripHtmlComments("a<!--\nmulti\nline\n-->b"), "ab");
});

test("Portfolio는 공개 원문을 보존하고 숨긴 주석 내용은 HTML에 남기지 않는다", async () => {
  const { html } = await getSitePage("portfolio");
  for (const visible of ["Personal Data", "Education", "42 SEOUL Innovation Academy"]) {
    assert.ok(html.includes(visible), `보존돼야 할 원문 누락: ${visible}`);
  }
  for (const hidden of ["<!--", "Research Interest", "Patents", "Awards"]) {
    assert.ok(!html.includes(hidden), `숨긴 주석 내용 노출: ${hidden}`);
  }
});

test("About은 원문 소개와 메일 링크를 그대로 렌더한다", async () => {
  const { html, title } = await getSitePage("about");
  assert.equal(title, "About");
  assert.ok(html.includes("<h2"));
  assert.ok(html.includes('href="mailto:'));
});

test("구 Jekyll 페이지 주소(/about.html)를 새 정적 경로로 연결한다", () => {
  assert.deepEqual(getSitePageRedirects(), [
    { source: "/about.html", destination: "/about/" },
    { source: "/portfolio.html", destination: "/portfolio/" },
    { source: "/search.html", destination: "/search/" },
  ]);
});
