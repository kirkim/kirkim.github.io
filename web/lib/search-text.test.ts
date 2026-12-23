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
