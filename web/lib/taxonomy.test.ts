import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildCategoryMenu,
  buildCategoryTags,
  categoryTagCanonicalPath,
  categoryTagHref,
  categoryTitle,
  tagTitle,
} from "./taxonomy.ts";

test("표시명: Jekyll title을 쓰고, 정의가 없으면 slug 그대로", () => {
  assert.equal(categoryTitle("ios"), "iOS");
  assert.equal(categoryTitle("42seoul"), "42Seoul");
  assert.equal(categoryTitle("new-cat"), "new-cat");
  assert.equal(tagTitle("c", "memory"), "Memory함수");
  assert.equal(tagTitle("42seoul", "get_next_line"), "Get_next_line");
  assert.equal(tagTitle("javascript", "nodejs"), "NodeJs");
  assert.equal(tagTitle("etc", "life"), "Life");
  // 같은 slug라도 카테고리마다 따로 정의한다
  assert.equal(tagTitle("c", "etc"), "ETC");
  assert.equal(tagTitle("ios", "etc"), "etc");
});

test("buildCategoryTags: 글이 있는 태그만, Jekyll 순서 뒤에 미정의 태그 사전순", () => {
  const posts = [
    { category: "ios", tags: ["ios"] },
    { category: "ios", tags: ["swift"] },
    { category: "ios", tags: ["swift", "swift"] },
    { category: "ios", tags: ["zeta", "alpha"] },
    { category: "c", tags: ["swift"] },
  ];
  assert.deepEqual(buildCategoryTags(posts, "ios"), [
    { slug: "swift", title: "Swift", count: 2 },
    { slug: "ios", title: "iOS", count: 1 },
    { slug: "alpha", title: "alpha", count: 1 },
    { slug: "zeta", title: "zeta", count: 1 },
  ]);
  // 다른 카테고리의 같은 slug는 섞지 않는다
  assert.deepEqual(buildCategoryTags(posts, "c"), [
    { slug: "swift", title: "swift", count: 1 },
  ]);
  // 정의만 있고 글이 없는 태그(42seoul 등)는 만들지 않는다
  assert.deepEqual(buildCategoryTags(posts, "42seoul"), []);
});

test("buildCategoryTags: 페이지네이션 세그먼트와 겹치는 `page` 태그와 빈 값은 제외", () => {
  const posts = [{ category: "c", tags: ["page", "", "string"] }];
  assert.deepEqual(buildCategoryTags(posts, "c"), [
    { slug: "string", title: "String함수", count: 1 },
  ]);
});

test("태그 목록 주소: 카테고리 아래, canonical은 자기 자신(끝 슬래시)", () => {
  assert.equal(categoryTagHref("ios", "swift"), "/category/ios/swift");
  assert.equal(categoryTagHref("a b", "c#"), "/category/a%20b/c%23");
  assert.equal(categoryTagCanonicalPath("ios", "swift", 1), "/category/ios/swift/");
  assert.equal(
    categoryTagCanonicalPath("42seoul", "cub3d", 2),
    "/category/42seoul/cub3d/page/2/",
  );
});

test("buildCategoryMenu: 카테고리 순서 유지, 표시명·전체 주소·하위 태그 주소", () => {
  const posts = [
    { category: "ios", tags: ["ios"] },
    { category: "ios", tags: ["swift"] },
    { category: "ios", tags: ["swift"] },
    { category: "new-cat", tags: [] },
  ];
  assert.deepEqual(
    buildCategoryMenu(posts, [
      { name: "ios", count: 3 },
      { name: "new-cat", count: 1 },
    ]),
    [
      {
        slug: "ios",
        title: "iOS",
        count: 3,
        href: "/category/ios",
        tags: [
          { slug: "swift", title: "Swift", count: 2, href: "/category/ios/swift" },
          { slug: "ios", title: "iOS", count: 1, href: "/category/ios/ios" },
        ],
      },
      { slug: "new-cat", title: "new-cat", count: 1, href: "/category/new-cat", tags: [] },
    ],
  );
});
