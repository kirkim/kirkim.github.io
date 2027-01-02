import { test } from "node:test";
import assert from "node:assert/strict";
import { markdownToSearchText } from "./search-text.ts";

test("markdownToSearchText: 코드 블록·태그·이미지·링크 주소 제외, 글자는 유지", () => {
  const md = [
    "## 제목 <kkr>강조</kkr>",
    "",
    "본문 `inline` 과 [링크 글자](https://example.com/x) ![대체](a.png)",
    "",
    "```swift",
    "let hidden = 1",
    "```",
    "",
    "<script>var no = 1;</script><style>.x{}</style>",
    "- 목록 **굵게**",
    "&lt;tag&gt; &#35;샵 A&nbsp;B",
  ].join("\n");
  const text = markdownToSearchText(md);
  assert.equal(text, "제목 강조 본문 inline 과 링크 글자 목록 굵게 <tag> #샵 A B");
  assert.doesNotMatch(text, /hidden|example\.com|a\.png|var no/);
});

test("markdownToSearchText: 결과는 NFC", () => {
  const out = markdownToSearchText("한글".normalize("NFD"));
  assert.equal(out, "한글".normalize("NFC"));
});

test("markdownToSearchText: 밑줄 식별자(단어 내부·앞·뒤)와 인라인 코드 식별자 보존", () => {
  const md = "`use_actor`와 size_t, my\\_var, `__init__`, _private, trailing_ 그리고 **굵게** _기울임_";
  const text = markdownToSearchText(md);
  for (const id of ["use_actor", "size_t", "my_var", "__init__", "_private", "trailing_"]) {
    assert.ok(text.includes(id), `${id} 누락: ${text}`);
  }
  assert.ok(text.includes("굵게") && text.includes("기울임"));
  assert.doesNotMatch(text, /[*`\\]/);
});

test("markdownToSearchText: 인라인 코드·본문의 `<`/`>`는 태그로 오인하지 않는다 (PR #15 리뷰)", () => {
  const md = [
    "헤더는 `<limits.h>`와 `<unistd.h>`를 씁니다.",
    "",
    "`$<`는 **첫재료**를 뜻하고 `$@`는 목표를 뜻한다 >",
    "",
    "비교식 a < b 이고 c > d 이다.",
    "",
    "<span>진짜 태그</span> <!-- 숨은 주석 --> <div title=\"속성값\">블록</div>",
  ].join("\n");
  const text = markdownToSearchText(md);
  for (const word of ["limits.h", "<limits.h>", "<unistd.h>", "$<", "첫재료", "$@", "a < b", "c > d", "진짜 태그", "블록"]) {
    assert.ok(text.includes(word), `${word} 누락: ${text}`);
  }
  assert.doesNotMatch(text, /숨은 주석|속성값|span|div/);
});

test("markdownToSearchText: 생 HTML 표 칸과 블록 경계에서 단어가 붙지 않는다", () => {
  const text = markdownToSearchText("<table><tr><td>왼쪽</td><td>오른쪽</td></tr></table>\n\n**굵**게");
  assert.ok(text.includes("왼쪽 오른쪽"), text);
  assert.ok(text.includes("굵게"), text);
});

test("markdownToSearchText: 리스트 안 펜스는 제외, 들여쓴 블록·리스트 안 표는 이전처럼 색인, GFM 표 글자 유지", () => {
  const md = [
    "문단",
    "",
    "    indented_code();",
    "",
    "* 목록",
    "    |조건|찾은문자열|",
    "    |:--:|:--:|",
    "    ```c",
    "    listed_fence();",
    "    ```",
    "",
    "| 머리 | 칸 |",
    "| --- | --- |",
    "| 값1 | 값2 |",
  ].join("\n");
  const text = markdownToSearchText(md);
  for (const w of ["indented_code", "찾은문자열", "머리", "칸", "값1", "값2"]) {
    assert.ok(text.includes(w), `${w} 누락: ${text}`);
  }
  assert.doesNotMatch(text, /listed_fence|```/);
  // 닫히지 않은 펜스(원문 실수)가 삼킨 뒤 본문은 이전처럼 색인
  assert.ok(markdownToSearchText("문단\n\n ```\n\n닫히지 않은 뒤 본문").includes("닫히지 않은 뒤 본문"));
  // 생 HTML <pre>는 펜스가 아니라 이전처럼 글자를 색인
  assert.ok(markdownToSearchText("<pre>raw_pre_text</pre>").includes("raw_pre_text"));
});

test("markdownToSearchText: 생 HTML 블록 안에서 글자로 보이는 펜스도 코드 예제라 제외, 앞뒤 문장은 보존", () => {
  const md = [
    "<h4 align=\"left\">&#60; 예제 코드 &#62;</h4>",
    "```c",
    "#include <unistd.h>",
    "int hidden_func(void) { return a < b; }",
    "```",
    "펜스 뒤 문장의 x < y 비교식",
    "",
    "일반 문단 `<limits.h>`와 `_under_score` 그리고 _private, trailing_",
    "",
    "```",
    "markdown_fence_hidden",
    "```",
    "끝 문장",
    "<h2>다음 절</h2>",
    "```c",
    "raw_block_code();",
    " ```",
    "",
    "```c",
    "long_close_code();",
    "````",
    "<h2>긴 닫는 표기 뒤 절</h2>",
    "````",
    "four_tick_code();",
    "```",
    "~~~",
    "still_four_tick_code();",
    "````",
    "",
    "네 개 펜스 뒤 본문",
    "",
    "* 1칸 들여쓴 닫는 줄 뒤 본문",
  ].join("\r\n");
  const text = markdownToSearchText(md);
  assert.doesNotMatch(text, /hidden_func|markdown_fence_hidden|raw_block_code|long_close_code|four_tick_code|```|#include|unistd/);
  for (const word of ["< 예제 코드 >", "펜스 뒤 문장", "x < y", "<limits.h>", "_under_score", "_private", "trailing_", "끝 문장", "다음 절", "1칸 들여쓴 닫는 줄 뒤 본문", "긴 닫는 표기 뒤 절", "네 개 펜스 뒤 본문"]) {
    assert.ok(text.includes(word), `${word} 누락: ${text}`);
  }
  assert.doesNotMatch(text, /\uE000/);
});

test("markdownToSearchText: 들여쓰기 코드·생 HTML <pre>는 기본 경로에서 보존, excludeAllCodeBlocks면 제외", () => {
  const md = [
    "본문 문장",
    "",
    "    indentedCode = 1",
    "",
    "<pre><code>rawPreCode()</code></pre>",
    "",
    "```",
    "fencedCode()",
    "```",
    "",
    "끝 `inlineCode`",
  ].join("\n");
  assert.equal(markdownToSearchText(md), "본문 문장 indentedCode = 1 rawPreCode() 끝 inlineCode");
  assert.equal(
    markdownToSearchText(md, { excludeAllCodeBlocks: true }),
    "본문 문장 끝 inlineCode",
  );
});
