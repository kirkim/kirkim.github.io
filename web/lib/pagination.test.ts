import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getPagedSegments,
  pageHref,
  parsePageParam,
} from "./pagination.ts";

test("pageHref: 1페이지는 목록 기본 주소, 2페이지부터 /page/N", () => {
  assert.equal(pageHref(1), "/");
  assert.equal(pageHref(2), "/page/2");
  assert.equal(pageHref(1, "/category/c"), "/category/c");
  assert.equal(pageHref(3, "/category/c/"), "/category/c/page/3");
  assert.equal(pageHref(2, "/archive/ios"), "/archive/ios/page/2");
});

test("parsePageParam: 정규 표기와 범위만 허용", () => {
  assert.equal(parsePageParam("2", 5), 2);
  assert.equal(parsePageParam("02", 5), null);
  assert.equal(parsePageParam("6", 5), null);
  assert.equal(parsePageParam("_empty", 5), null);
});

test("getPagedSegments: 2페이지부터, 1페이지뿐이면 빈 배열", () => {
  assert.deepEqual(getPagedSegments(1), []);
  assert.deepEqual(getPagedSegments(3), ["2", "3"]);
});
