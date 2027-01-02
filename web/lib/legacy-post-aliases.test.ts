// 카테고리 변경 전 구 주소 별칭: 실제 글과의 대응, 기존 구 주소 보존, 잘못된 표는 빌드 실패
import test from "node:test";
import assert from "node:assert/strict";
import { LEGACY_POST_ALIASES, legacyPostAliasRedirects } from "./legacy-post-aliases.ts";
import { getAllPosts, getPostBody, getRedirects } from "./posts.ts";
import { createLegacyLinkResolver } from "./legacy-links.ts";

const posts = getAllPosts();

test("별칭 12개는 모두 실제 글로 가고, 구 주소의 날짜·파일명이 대상 글과 같다", () => {
  assert.equal(LEGACY_POST_ALIASES.length, 12);
  for (const { source, slugPath } of LEGACY_POST_ALIASES) {
    const post = posts.find((p) => p.slugPath === slugPath);
    assert.ok(post, slugPath);
    // 카테고리 세그먼트만 다르고 /YYYY/MM/DD/<파일명>.html 부분은 현재 oldPath와 같아야 한다
    const tail = (u: string) => u.split("/").slice(2).join("/");
    assert.equal(tail(source), tail(post.oldPath), `${source} vs ${post.oldPath}`);
    assert.notEqual(source.split("/")[1], post.oldPath.split("/")[1]);
  }
});

test("getRedirects는 글마다 현재 구 주소를 그대로 두고 별칭만 덧붙인다", () => {
  const redirects = getRedirects();
  assert.equal(redirects.length, posts.length + LEGACY_POST_ALIASES.length);
  assert.deepEqual(
    redirects.slice(0, posts.length).map((r) => r.source),
    posts.map((p) => p.oldPath),
  );
  assert.equal(new Set(redirects.map((r) => r.source)).size, redirects.length);
});

test("본문에 남아 있던 구 주소 링크 42개가 모두 새 글 경로로 풀린다", () => {
  const resolve = createLegacyLinkResolver(getRedirects());
  const aliasSources = new Set(LEGACY_POST_ALIASES.map((a) => a.source));
  let found = 0;
  for (const p of posts) {
    for (const m of getPostBody(p).matchAll(/https?:\/\/kirkim\.github\.io(\/(?:python|swift)\/[^\s)"'>\]]+)/g)) {
      const path = m[1].split(/[#?]/)[0];
      if (!aliasSources.has(path)) continue;
      found++;
      assert.match(resolve(m[0]) ?? "", /^\/posts\/(etc\/languages|ios\/swift)\//, m[0]);
    }
  }
  assert.equal(found, 42);
});

test("대상 없음·현재 구 주소와 겹침·중복은 throw", () => {
  const fake = [{ slugPath: "a/b", oldPath: "/a/2020/01/01/b.html" }];
  assert.throws(() => legacyPostAliasRedirects(fake, [{ source: "/x.html", slugPath: "a/zz" }]), /대상 글 없음/);
  assert.throws(
    () => legacyPostAliasRedirects(fake, [{ source: "/a/2020/01/01/b.html", slugPath: "a/b" }]),
    /겹침/,
  );
  assert.throws(
    () =>
      legacyPostAliasRedirects(fake, [
        { source: "/x.html", slugPath: "a/b" },
        { source: "/x.html", slugPath: "a/b" },
      ]),
    /중복/,
  );
  assert.deepEqual(legacyPostAliasRedirects(fake, [{ source: "/old/2020/01/01/b.html", slugPath: "a/b" }]), [
    { source: "/old/2020/01/01/b.html", destination: "/posts/a/b" },
  ]);
});
