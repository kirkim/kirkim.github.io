import { test } from "node:test";
import assert from "node:assert/strict";
import {
  categoryCanonicalPath,
  categoryFromHomePath,
  categoryPageHref,
  homeCategoryHref,
} from "./category-href.ts";

test("카테고리 주소: 독립 페이지와 홈 목록을 구분한다", () => {
  assert.equal(categoryPageHref("ios"), "/category/ios");
  assert.equal(homeCategoryHref("42seoul"), "/archive/42seoul");
  assert.equal(homeCategoryHref("a b"), "/archive/a%20b");
});

test("categoryFromHomePath: 홈 경로에서 선택 카테고리를 읽는다", () => {
  assert.equal(categoryFromHomePath("/"), null);
  assert.equal(categoryFromHomePath("/page/3/"), null);
  assert.equal(categoryFromHomePath("/archive/c"), "c");
  assert.equal(categoryFromHomePath("/archive/c/"), "c");
  assert.equal(categoryFromHomePath("/archive/ios/page/2/"), "ios");
  assert.equal(categoryFromHomePath("/archive/a%20b/"), "a b");
});

test("categoryCanonicalPath: 같은 카테고리·페이지의 독립 주소(끝 슬래시 포함)", () => {
  assert.equal(categoryCanonicalPath("c", 1), "/category/c/");
  assert.equal(categoryCanonicalPath("ios", 3), "/category/ios/page/3/");
  assert.equal(categoryCanonicalPath("a b", 2), "/category/a%20b/page/2/");
});
