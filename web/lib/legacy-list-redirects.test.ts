import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LEGACY_HOME_LAST_PAGE,
  LEGACY_TAG_PAGES,
  legacyHomePageRedirects,
  legacyTagRedirects,
} from "./legacy-list-redirects.ts";

test("밑줄 파일명은 라이브에서 확인한 하이픈 주소로 매핑", () => {
  const names = new Set(LEGACY_TAG_PAGES.map((t) => t.name));
  for (const name of ["42seoul-ft-cub3d", "42seoul-ft-prinf", "42seoul-ft-server", "javascript-html-css"]) {
    assert.ok(names.has(name), name);
  }
  assert.ok(LEGACY_TAG_PAGES.every((t) => !t.name.includes("_")));
});

// 롤백 ref `b1c6392`의 `_featured_tags/*` 20개에서 따로 옮긴 고정 주소 계약.
// 구 주소 = `/tag/<파일명(확장자 제외, _ → -)>/`, 목적지 = `/category/<front matter category>/<slug>/`.
const LEGACY_TAG_CONTRACT: readonly [string, string][] = [
  ["/tag/42seoul-exam/", "/category/42seoul/exam/"],
  ["/tag/42seoul-ft-cub3d/", "/category/42seoul/cub3d/"],
  ["/tag/42seoul-ft-prinf/", "/category/42seoul/ft_printf/"],
  ["/tag/42seoul-ft-server/", "/category/42seoul/server/"],
  ["/tag/42seoul-gnl/", "/category/42seoul/get_next_line/"],
  ["/tag/42seoul-libft/", "/category/42seoul/libft/"],
  ["/tag/42seoul-netwhat/", "/category/42seoul/netwhat/"],
  ["/tag/42seoul-pipex/", "/category/42seoul/pipex/"],
  ["/tag/c-etc/", "/category/c/etc/"],
  ["/tag/c-inout/", "/category/c/inout/"],
  ["/tag/c-memory/", "/category/c/memory/"],
  ["/tag/c-string/", "/category/c/string/"],
  ["/tag/etc-languages/", "/category/etc/languages/"],
  ["/tag/etc-linux/", "/category/etc/life/"],
  ["/tag/etc-tips/", "/category/etc/tips/"],
  ["/tag/ios-ios/", "/category/ios/ios/"],
  ["/tag/ios-swift/", "/category/ios/swift/"],
  ["/tag/javascript-basic/", "/category/javascript/basic/"],
  ["/tag/javascript-html-css/", "/category/javascript/nodejs/"],
  ["/tag/javascript-study/", "/category/javascript/study/"],
];

test("태그: 구 주소 20개와 목적지가 고정 계약과 일치", () => {
  const { redirects, skipped } = legacyTagRedirects(LEGACY_TAG_PAGES);
  assert.deepEqual(skipped, []);
  assert.deepEqual(
    redirects.map((r) => [r.source, r.destination]).sort(),
    [...LEGACY_TAG_CONTRACT].sort(),
  );
});

test("태그: 새 목록이 있는 조합만 canonical 주소로, 없는 조합은 skipped", () => {
  const { redirects, skipped } = legacyTagRedirects([
    { category: "42seoul", tag: "get_next_line" },
    { category: "javascript", tag: "nodejs" },
  ]);
  assert.deepEqual(redirects, [
    { source: "/tag/42seoul-gnl/", destination: "/category/42seoul/get_next_line/" },
    { source: "/tag/javascript-html-css/", destination: "/category/javascript/nodejs/" },
  ]);
  assert.equal(skipped.length, LEGACY_TAG_PAGES.length - 2);
  assert.ok(skipped.includes("/tag/ios-swift/"));
});

test("태그: 같은 slug라도 카테고리가 다르면 매칭하지 않음", () => {
  // c 카테고리의 etc 태그(/tag/c-etc/)는 etc 카테고리 자체와 무관하다
  const { redirects } = legacyTagRedirects([{ category: "etc", tag: "etc" }]);
  assert.deepEqual(redirects, []);
});

test("페이지: /page-2/부터 /page/N/, /page-1/은 없음, 구 범위(17)에서 멈춤", () => {
  const r = legacyHomePageRedirects(17);
  assert.equal(r.length, 16);
  assert.deepEqual(r[0], { source: "/page-2/", destination: "/page/2/" });
  assert.deepEqual(r.at(-1), { source: "/page-17/", destination: "/page/17/" });
  assert.ok(!r.some((x) => x.source === "/page-1/"));
  assert.equal(legacyHomePageRedirects(30).length, LEGACY_HOME_LAST_PAGE - 1);
  assert.equal(legacyHomePageRedirects(5).at(-1)?.source, "/page-5/");
  assert.deepEqual(legacyHomePageRedirects(1), []);
});
