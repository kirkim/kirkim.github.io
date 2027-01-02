import { test } from "node:test";
import assert from "node:assert/strict";
import { getPostNeighbors, type NeighborSource } from "./post-neighbors.ts";

// 최신순(getAllPosts()와 같은 방향)
const posts: NeighborSource[] = [
  { slugPath: "ios/new", title: "최신", date: "2024-03-01" },
  { slugPath: "c/mid 글#1", title: "중간", date: "2023-02-01" },
  { slugPath: "c/old", title: "가장 오래됨", date: "2021-01-01" },
];

test("getPostNeighbors: 중간 글은 오래된 글·최근 글 모두", () => {
  assert.deepEqual(getPostNeighbors(posts, "c/mid 글#1"), {
    older: { title: "가장 오래됨", date: "2021-01-01", href: "/posts/c/old/" },
    newer: { title: "최신", date: "2024-03-01", href: "/posts/ios/new/" },
  });
});

test("getPostNeighbors: 가장 최근 글은 오래된 쪽만", () => {
  const n = getPostNeighbors(posts, "ios/new");
  assert.equal(n.newer, null);
  // 공백·한글·# 은 세그먼트별로 인코딩된 export 주소
  assert.equal(n.older?.href, "/posts/c/mid%20%EA%B8%80%231/");
});

test("getPostNeighbors: 가장 오래된 글은 최근 쪽만", () => {
  const n = getPostNeighbors(posts, "c/old");
  assert.equal(n.older, null);
  assert.equal(n.newer?.title, "중간");
});

test("getPostNeighbors: 글 하나뿐이거나 대상이 없으면 둘 다 null", () => {
  const empty = { older: null, newer: null };
  assert.deepEqual(getPostNeighbors([posts[0]], "ios/new"), empty);
  assert.deepEqual(getPostNeighbors(posts, "none"), empty);
  assert.deepEqual(getPostNeighbors([], "ios/new"), empty);
});
