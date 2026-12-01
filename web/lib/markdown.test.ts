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
  const unknown = "https://kirkim.github.io/python/2021/03/14/basic1.html";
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
