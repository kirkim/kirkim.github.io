import { test } from "node:test";
import assert from "node:assert/strict";
import {
  postAbsoluteUrl,
  postDescription,
  postSocialMetadata,
  type SocialPost,
} from "./post-social-metadata.ts";

const SITE = { title: "KirKim", url: "https://example.com" };

function post(extra: Partial<SocialPost> = {}): SocialPost {
  return {
    slugPath: "ios/swift/use_actor",
    title: "actor 사용하기",
    subtitle: "",
    category: "ios",
    date: "2022-03-04",
    tags: ["ios"],
    ...extra,
  };
}

test("postDescription: 부제가 있으면 부제, 없으면 카테고리 표시명 · 날짜", () => {
  assert.equal(postDescription(post({ subtitle: "부제" })), "부제");
  assert.equal(postDescription(post()), "iOS · 2022-03-04");
  // 표시명 정의가 없는 카테고리는 slug 그대로
  assert.equal(postDescription(post({ category: "unknown" })), "unknown · 2022-03-04");
});

test("postAbsoluteUrl: 세그먼트별 인코딩, 끝 슬래시, 이중 인코딩 없음", () => {
  assert.equal(
    postAbsoluteUrl("ios/swift/use_actor", SITE.url),
    "https://example.com/posts/ios/swift/use_actor/",
  );
  assert.equal(
    postAbsoluteUrl("c/한글 제목#1?x", "https://example.com/"),
    "https://example.com/posts/c/%ED%95%9C%EA%B8%80%20%EC%A0%9C%EB%AA%A9%231%3Fx/",
  );
  assert.equal(
    postAbsoluteUrl("c/100%", SITE.url),
    "https://example.com/posts/c/100%25/",
  );
});

test("postSocialMetadata: OG·X에 글 제목·설명을 담고 이미지는 파일 규칙에 맡긴다", () => {
  const meta = postSocialMetadata(post({ subtitle: "부제" }), SITE);
  assert.equal(meta.title, "actor 사용하기 · KirKim");
  assert.equal(meta.description, "부제");
  assert.deepEqual(meta.openGraph, {
    type: "article",
    title: "actor 사용하기",
    description: "부제",
    url: "https://example.com/posts/ios/swift/use_actor/",
    siteName: "KirKim",
    locale: "ko_KR",
    publishedTime: "2022-03-04",
    section: "iOS",
    tags: ["ios"],
  });
  assert.deepEqual(meta.twitter, {
    card: "summary_large_image",
    title: "actor 사용하기",
    description: "부제",
  });
  // root layout의 canonical·verification을 덮지 않도록 그 키는 반환하지 않는다
  assert.equal("alternates" in meta, false);
  assert.equal("verification" in meta, false);
});

test("postSocialMetadata: 부모 OG 이미지 한 장을 OG·X 양쪽에 같은 주소로 싣는다", () => {
  const images = [
    { url: "https://example.com/opengraph-image.png?h", width: 1200, height: 630, alt: "대체 텍스트" },
  ];
  const meta = postSocialMetadata(post(), SITE, images);
  assert.deepEqual((meta.openGraph as { images?: unknown }).images, images);
  assert.deepEqual((meta.twitter as { images?: unknown }).images, images);
});

test("postSocialMetadata: 부모 이미지가 없으면 images 키를 만들지 않는다", () => {
  const meta = postSocialMetadata(post(), SITE);
  assert.equal("images" in (meta.openGraph as object), false);
  assert.equal("images" in (meta.twitter as object), false);
});
