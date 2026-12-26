import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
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

// 구 Jekyll 원본(_featured_tags)이 저장소에 남아 있는 동안 표가 원본과 어긋나지 않게 지킨다.
const LEGACY_DIR = path.join(process.cwd(), "..", "_featured_tags");
test("태그 표가 _featured_tags의 category·slug와 일치", { skip: !fs.existsSync(LEGACY_DIR) }, () => {
  const fromFiles = fs
    .readdirSync(LEGACY_DIR)
    .map((file) => {
      const { data } = matter(fs.readFileSync(path.join(LEGACY_DIR, file), "utf8"));
      return `${data.category}/${data.slug}`;
    })
    .sort();
  const table = LEGACY_TAG_PAGES.map((t) => `${t.category}/${t.tag}`).sort();
  assert.deepEqual(table, fromFiles);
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
