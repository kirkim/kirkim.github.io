// 렌더 파이프라인 회귀 테스트: 실제 글 매핑(getRedirects)으로 구 URL 링크가 바뀌는지 확인
import test from "node:test";
import assert from "node:assert/strict";
import { renderMarkdown } from "./markdown.ts";
import { getRedirects } from "./posts.ts";
import { toExportHref } from "./post-url.ts";

const OLD = "/c/2021/02/04/strlen.html";
const redirect = getRedirects().find((r) => r.source === OLD);
if (!redirect) throw new Error(`테스트 전제 실패: ${OLD} 매핑 없음`);
const want = toExportHref(redirect.destination);

test("Markdown 링크와 생 HTML <a>를 새 글 경로로 바꾼다", async () => {
  const html = await renderMarkdown(
    [
      `[md](https://kirkim.github.io${OLD})`,
      "",
      `<a href="https://kirkim.github.io${OLD}" target="_blank">raw</a>`,
      "",
      `[hash](https://kirkim.github.io${OLD}#top)`,
    ].join("\n"),
  );
  assert.ok(html.includes(`<a href="${want}">md</a>`), html);
  assert.ok(html.includes(`<a href="${want}" target="_blank">raw</a>`), html);
  assert.ok(html.includes(`<a href="${want}#top">hash</a>`), html);
  assert.ok(!html.includes(`kirkim.github.io${OLD}`), html);
});

test("코드·이미지·미일치 URL은 그대로 둔다", async () => {
  const unknown = "https://kirkim.github.io/c/2099/01/01/not-a-post.html";
  const html = await renderMarkdown(
    [
      `\`https://kirkim.github.io${OLD}\``,
      "",
      "```",
      `https://kirkim.github.io${OLD}`,
      "```",
      "",
      `![img](https://kirkim.github.io/assets/img/a.png)`,
      "",
      `[unknown](${unknown})`,
    ].join("\n"),
  );
  // 인라인 코드 + 코드블록 = 원래 URL 2회
  assert.equal(html.split(`https://kirkim.github.io${OLD}`).length - 1, 2, html);
  assert.ok(html.includes(`src="https://kirkim.github.io/assets/img/a.png"`), html);
  assert.ok(html.includes(`<a href="${unknown}">unknown</a>`), html);
});

test("카테고리 변경 전 구 주소(명시 별칭)도 현재 글 경로로 바꾼다", async () => {
  const html = await renderMarkdown(
    [
      "[py](https://kirkim.github.io/python/2021/03/14/basic1.html)",
      "",
      '<a href="https://kirkim.github.io/swift/2022/08/09/error_handling.html#x">sw</a>',
    ].join("\n"),
  );
  assert.ok(html.includes('<a href="/posts/etc/languages/basic1/">py</a>'), html);
  assert.ok(html.includes('<a href="/posts/ios/swift/error_handling/#x">sw</a>'), html);
});

// jupyz_basic1 원문 <kkr> 안의 빈 줄 하나를 지웠다(글자·태그는 그대로). CommonMark에서는 빈 줄이
// HTML 블록을 끝내 </kkr>가 <p> 안으로 들어가고 HTML 파서가 이를 버려, 상자가 (3)~(5)절까지 감쌌다.
test("실제 글 jupyz_basic1: <kkr> 상자가 뒤 절을 감싸지 않는다", async () => {
  const { readFileSync } = await import("node:fs");
  const matter = (await import("gray-matter")).default;
  const src = new URL("../content/posts/etc/languages/2021-03-27-jupyz_basic1.md", import.meta.url);
  const html = await renderMarkdown(matter(readFileSync(src, "utf8")).content);
  const boxes = [...html.matchAll(/<kkr>([\s\S]*?)<\/kkr>/g)].map((m) => m[1]);
  assert.equal(boxes.length, 4, html);
  for (const box of boxes) assert.ok(!/<h\d|<pre|<kkr/.test(box), box);
  // 두 설치 명령은 여전히 첫 상자 안에 있다
  assert.ok(boxes[0].includes("pip install numpy") && boxes[0].includes("pip install pandas"), boxes[0]);
});

// gnl 글 두 편: 생 HTML heading 바로 다음 줄의 목록/펜스가 HTML 블록에 붙어 글자로 보였다.
// 원문에는 heading 뒤 빈 줄만 넣었고, gnl_main <출력> 상자 안 빈 줄 하나를 지웠다(글자·태그·CRLF 그대로).
async function renderGnl(name: string) {
  const { readFileSync } = await import("node:fs");
  const matter = (await import("gray-matter")).default;
  const src = new URL(`../content/posts/42seoul/gnl/2021-02-27-${name}.md`, import.meta.url);
  const content = matter(readFileSync(src, "utf8")).content;
  return { content, html: await renderMarkdown(content) };
}

test("실제 글 gnl_util_func: 목록·<unistd.h>·코드 블록이 제대로 렌더링되고 색인된다", async () => {
  const { markdownToSearchText } = await import("./search-text.ts");
  const { content, html } = await renderGnl("gnl_util_func");
  assert.ok(html.includes("<code>&#x3C;unistd.h></code>"), html);
  assert.ok(!html.includes("<unistd"), html);
  assert.equal((html.match(/<ul>/g) ?? []).length, 1, html);
  assert.equal((html.match(/<ol>/g) ?? []).length, 1, html);
  // 네 함수 모두 각자의 C 코드 블록이고, 펜스 표기나 heading이 코드 안에 남지 않는다
  const codes = [...html.matchAll(/<code class="hljs language-c">([\s\S]*?)<\/code>/g)].map((m) => m[1]);
  assert.equal(codes.length, 4, html);
  for (const code of codes) assert.ok(!/```|&#x3C;h\d/.test(code), code);
  assert.ok(!html.includes("```"), html);
  const text = markdownToSearchText(content);
  assert.ok(text.includes("<unistd.h>헤더파일"), text);
  assert.ok(!text.includes("ft_memcpy(result"), text);
});

test("실제 글 gnl_main: 첫 코드 펜스와 출력 상자가 각자 닫힌다", async () => {
  const { html } = await renderGnl("gnl_main");
  assert.ok(html.includes("<ul>\n<li>여러가지 방법으로"), html);
  assert.ok(!html.includes("**"), html);
  const codes = [...html.matchAll(/<code class="hljs language-c">([\s\S]*?)<\/code>/g)].map((m) => m[1]);
  assert.equal(codes.length, 1, html);
  const code = codes[0].replace(/<[^>]+>/g, "");
  assert.ok(code.includes("int main(void)") && code.trimEnd().endsWith("}") && !code.includes("```"), code);
  const boxes = [...html.matchAll(/<kkr>([\s\S]*?)<\/kkr>/g)].map((m) => m[1]);
  assert.equal(boxes.length, 2, html);
  for (const box of boxes) assert.ok(!/<h\d|<pre|<p>|<kkr/.test(box), box);
  assert.ok(boxes[1].includes("./a.out") && boxes[1].includes("2: nice to meet you!"), boxes[1]);
  // 마지막 이전포스트 heading은 상자 밖에 있다
  assert.ok(/<\/kkr>\s*<hr>[\s\S]*<h2 id="이전포스트/.test(html), html);
});
