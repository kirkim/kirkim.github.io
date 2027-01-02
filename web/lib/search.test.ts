import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeSnippet,
  normalize,
  searchPosts,
  tokenize,
  type BodyIndex,
  type SearchEntry,
} from "./search.ts";

const entry = (over: Partial<SearchEntry> & { slugPath: string }): SearchEntry => ({
  href: `/posts/${over.slugPath}/`,
  title: "",
  subtitle: "",
  category: "etc",
  tags: [],
  date: "2021-01-01",
  ...over,
});

const entries = [
  entry({ slugPath: "ios/actor", title: "Swift Actor 정리", category: "ios", tags: ["swift", "concurrency"], date: "2023-05-01" }),
  entry({ slugPath: "c/pointer", title: "포인터와 배열", subtitle: "C 언어 기초", category: "c", date: "2021-03-01" }),
  entry({ slugPath: "js/closure", title: "클로저", category: "javascript", tags: ["JS"], date: "2022-01-01" }),
];

const body: BodyIndex = {
  version: 1,
  bodies: {
    "ios/actor": "데이터 경쟁을 막는 actor 격리",
    "c/pointer": "malloc으로 동적 할당한 메모리를 free 한다",
    "js/closure": "Swift에도 클로저가 있다",
  },
};

test("normalize/tokenize: NFC·소문자·공백, 중복 단어 제거", () => {
  const nfd = "포인터".normalize("NFD");
  assert.equal(normalize(`  ${nfd}  ABC `), "포인터 abc");
  assert.deepEqual(tokenize(" Swift  swift actor "), ["swift", "actor"]);
  assert.deepEqual(tokenize("   "), []);
});

test("searchPosts: 빈 검색어는 결과 없음", () => {
  assert.deepEqual(searchPosts(entries, "  ", body), []);
});

test("searchPosts: 영문 대소문자 무시, 제목 일치가 본문 일치보다 위", () => {
  const r = searchPosts(entries, "SWIFT", body);
  assert.deepEqual(r.map((x) => x.entry.slugPath), ["ios/actor", "js/closure"]);
  assert.equal(r[0].snippet, null);
  assert.match(r[1].snippet ?? "", /Swift에도/);
});

test("searchPosts: 한글 부분 일치와 NFD 입력", () => {
  assert.deepEqual(searchPosts(entries, "포인".normalize("NFD"), null).map((x) => x.entry.slugPath), ["c/pointer"]);
  assert.deepEqual(searchPosts(entries, "기초", null).map((x) => x.entry.slugPath), ["c/pointer"]);
});

test("searchPosts: 다중 단어는 AND (필드가 달라도 됨)", () => {
  assert.deepEqual(searchPosts(entries, "c 포인터", null).map((x) => x.entry.slugPath), ["c/pointer"]);
  assert.deepEqual(searchPosts(entries, "포인터 swift", body), []);
  assert.deepEqual(searchPosts(entries, "포인터 malloc", body).map((x) => x.entry.slugPath), ["c/pointer"]);
});

test("searchPosts: 본문 색인이 없으면 요약 필드만 검색", () => {
  assert.deepEqual(searchPosts(entries, "malloc", null), []);
  assert.equal(searchPosts(entries, "malloc", body).length, 1);
});

test("searchPosts: 점수가 같으면 최신 글 우선", () => {
  const same = [
    entry({ slugPath: "a", title: "테스트", date: "2020-01-01" }),
    entry({ slugPath: "b", title: "테스트", date: "2024-01-01" }),
  ];
  assert.deepEqual(searchPosts(same, "테스트", null).map((x) => x.entry.slugPath), ["b", "a"]);
});

test("searchPosts: 본문에서만 찾은 글끼리는 자주 나온 글이 위(최대 5회까지 반영)", () => {
  const list = [
    entry({ slugPath: "new", title: "최신", date: "2024-01-01" }),
    entry({ slugPath: "old", title: "예전", date: "2020-01-01" }),
  ];
  const idx: BodyIndex = { version: 1, bodies: { new: "포인터 한 번", old: "포인터 포인터 포인터" } };
  const r = searchPosts(list, "포인터", idx);
  assert.deepEqual(r.map((x) => x.entry.slugPath), ["old", "new"]);
  assert.equal(r[0].score, 1.5);
});

test("searchPosts: 밑줄 식별자로 본문 검색", () => {
  const list = [entry({ slugPath: "a", title: "글" })];
  const idx: BodyIndex = { version: 1, bodies: { a: "use_actor 와 __init__ 를 쓴다" } };
  assert.equal(searchPosts(list, "use_actor", idx).length, 1);
  assert.equal(searchPosts(list, "__INIT__", idx).length, 1);
  assert.equal(searchPosts(list, "use actor", idx).length, 1);
});

test("makeSnippet: 검색어 주변만 자르고 잘린 쪽에 …", () => {
  const text = `${"가".repeat(60)} 목표단어 ${"나".repeat(60)}`;
  const s = makeSnippet(text, "목표단어", 10);
  assert.ok(s.startsWith("…") && s.endsWith("…"));
  assert.match(s, /목표단어/);
  assert.equal(makeSnippet("짧은 글", "없음"), "짧은 글");
});
