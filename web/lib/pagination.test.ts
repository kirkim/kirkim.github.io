import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getPageGroup,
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

test("getPageGroup: 10개 단위 묶음과 인접 묶음 첫 페이지(17페이지 기준)", () => {
  const g = (page: number, total = 17) => getPageGroup(page, total);
  // 첫 묶음: 이전 없음, 다음은 11
  assert.deepEqual(g(1), { start: 1, end: 10, prevGroupPage: null, nextGroupPage: 11 });
  assert.deepEqual(g(7), { start: 1, end: 10, prevGroupPage: null, nextGroupPage: 11 });
  // 10/11 경계
  assert.deepEqual(g(10), { start: 1, end: 10, prevGroupPage: null, nextGroupPage: 11 });
  assert.deepEqual(g(11), { start: 11, end: 17, prevGroupPage: 1, nextGroupPage: null });
  // 마지막(잔여) 묶음: 다음 없음, 이전은 1
  assert.deepEqual(g(17), { start: 11, end: 17, prevGroupPage: 1, nextGroupPage: null });
});

test("getPageGroup: 20/21 경계와 가운데 묶음", () => {
  assert.deepEqual(getPageGroup(20, 35), { start: 11, end: 20, prevGroupPage: 1, nextGroupPage: 21 });
  assert.deepEqual(getPageGroup(21, 35), { start: 21, end: 30, prevGroupPage: 11, nextGroupPage: 31 });
  assert.deepEqual(getPageGroup(35, 35), { start: 31, end: 35, prevGroupPage: 21, nextGroupPage: null });
  // 정확히 나누어떨어지는 마지막 묶음
  assert.deepEqual(getPageGroup(30, 30), { start: 21, end: 30, prevGroupPage: 11, nextGroupPage: null });
});

test("getPageGroup: 한 묶음뿐이거나 1페이지뿐이면 양쪽 모두 비활성", () => {
  assert.deepEqual(getPageGroup(4, 7), { start: 1, end: 7, prevGroupPage: null, nextGroupPage: null });
  assert.deepEqual(getPageGroup(10, 10), { start: 1, end: 10, prevGroupPage: null, nextGroupPage: null });
  assert.deepEqual(getPageGroup(1, 1), { start: 1, end: 1, prevGroupPage: null, nextGroupPage: null });
});
