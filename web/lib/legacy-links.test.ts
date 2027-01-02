// 실행: npm test  (node --test --experimental-strip-types)
import test from "node:test";
import assert from "node:assert/strict";
import {
  createLegacyLinkResolver,
  rehypeLegacyLinks,
  type HastNode,
} from "./legacy-links.ts";
import { toExportHref } from "./post-url.ts";

const resolve = createLegacyLinkResolver([
  { source: "/c/2021/02/04/strlen.html", destination: "/posts/c/basic/strlen" },
  {
    source: "/c/2021/02/17/filefunc(1).html",
    destination: "/posts/c/file/filefunc(1)",
  },
  { source: "/ios/2023/07/22/한글 글.html", destination: "/posts/ios/한글 글" },
]);

test("절대/프로토콜 상대/루트 상대 URL을 새 경로로 바꾼다", () => {
  const want = "/posts/c/basic/strlen/";
  assert.equal(resolve("https://kirkim.github.io/c/2021/02/04/strlen.html"), want);
  assert.equal(resolve("http://kirkim.github.io/c/2021/02/04/strlen.html"), want);
  assert.equal(resolve("HTTPS://KIRKIM.GITHUB.IO/c/2021/02/04/strlen.html"), want);
  assert.equal(resolve("https://kirkim.github.io:443/c/2021/02/04/strlen.html"), want);
  assert.equal(resolve("//kirkim.github.io/c/2021/02/04/strlen.html"), want);
  assert.equal(resolve("/c/2021/02/04/strlen.html"), want);
  assert.equal(resolve("  /c/2021/02/04/strlen.html "), want);
});

test("괄호·한글·공백·percent-encoding을 같은 글로 맞춘다", () => {
  assert.equal(
    resolve("https://kirkim.github.io/c/2021/02/17/filefunc(1).html"),
    "/posts/c/file/filefunc(1)/",
  );
  assert.equal(
    resolve("/c/2021/02/17/filefunc%281%29.html"),
    "/posts/c/file/filefunc(1)/",
  );
  const korean = "/posts/ios/%ED%95%9C%EA%B8%80%20%EA%B8%80/";
  assert.equal(resolve("/ios/2023/07/22/한글 글.html"), korean);
  assert.equal(
    resolve("/ios/2023/07/22/%ED%95%9C%EA%B8%80%20%EA%B8%80.html"),
    korean,
  );
  // NFD(맥 파일명 형태)로 들어와도 NFC로 맞춘다
  assert.equal(resolve("/ios/2023/07/22/한글 글.html".normalize("NFD")), korean);
});

test("query/hash는 보존한다", () => {
  assert.equal(
    resolve("https://kirkim.github.io/c/2021/02/04/strlen.html#구현"),
    "/posts/c/basic/strlen/#%EA%B5%AC%ED%98%84",
  );
  assert.equal(
    resolve("/c/2021/02/04/strlen.html?a=1#x"),
    "/posts/c/basic/strlen/?a=1#x",
  );
});

test("확실하지 않은 링크는 그대로 둔다(null)", () => {
  for (const href of [
    "https://kirkim.github.io/python/2021/03/14/basic1.html", // 매핑에 없는 구 URL
    "https://kirkim.github.io/c/2021/02/04/strlen", // .html 없음
    "https://kirkim.github.io/c/2021/02/04/strlen.html/",
    "https://kirkim.github.io/assets/img/a.png",
    "https://kirkim.github.io:8080/c/2021/02/04/strlen.html", // 비표준 포트
    "https://u:p@kirkim.github.io/c/2021/02/04/strlen.html", // 계정 정보
    "https://other.github.io/c/2021/02/04/strlen.html",
    "https://kirkim.github.io.evil.com/c/2021/02/04/strlen.html",
    "c/2021/02/04/strlen.html", // 문서 상대
    "../c/2021/02/04/strlen.html",
    "#strlen",
    "mailto:a@b.c",
    "javascript:alert(1)",
    "/c/2021/02/04/strlen%2Ehtml%2F", // 세그먼트 속 %2F
    "/c/2021/02/04/%E0%A4%A.html", // 깨진 escape
    "",
  ]) {
    assert.equal(resolve(href), null, href);
  }
});

test("정규화 후 서로 다른 글로 갈리는 source는 바꾸지 않는다", () => {
  const r = createLegacyLinkResolver([
    { source: "/x/한.html", destination: "/posts/a" },
    { source: "/x/한.html".normalize("NFD"), destination: "/posts/b" },
  ]);
  assert.equal(r("/x/한.html"), null);
});

test("post-url toExportHref는 trailing slash와 세그먼트 인코딩을 적용한다", () => {
  assert.equal(toExportHref("/posts/a/b c/#d"), "/posts/a/b%20c/%23d/");
  assert.equal(toExportHref("/posts/a/"), "/posts/a/");
});

test("rehype 플러그인은 a[href]만 바꾸고 img/텍스트는 그대로 둔다", () => {
  const url = "https://kirkim.github.io/c/2021/02/04/strlen.html";
  const tree: HastNode = {
    type: "root",
    children: [
      { type: "element", tagName: "a", properties: { href: url }, children: [] },
      { type: "element", tagName: "img", properties: { src: url }, children: [] },
      {
        type: "element",
        tagName: "code",
        properties: {},
        children: [{ type: "text", value: url }],
      },
      { type: "element", tagName: "a", properties: { href: "https://example.com" }, children: [] },
    ],
  };
  rehypeLegacyLinks({ resolve })(tree);
  const [a, img, code, ext] = tree.children!;
  assert.equal(a.properties?.href, "/posts/c/basic/strlen/");
  assert.equal(img.properties?.src, url);
  assert.equal(code.children?.[0].value, url);
  assert.equal(ext.properties?.href, "https://example.com");
});
