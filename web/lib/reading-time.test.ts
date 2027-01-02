import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CJK_CHARS_PER_MINUTE,
  WORDS_PER_MINUTE,
  countReadingUnits,
  markdownReadingMinutes,
  readingMinutes,
} from "./reading-time.ts";

test("countReadingUnits: 한국어는 글자, 영문·숫자는 단어로 센다", () => {
  assert.deepEqual(countReadingUnits("Swift에서 actor를 쓴다"), { cjkChars: 5, words: 2 });
  assert.deepEqual(countReadingUnits("use_actor size_t don't 2024 漢字"), { cjkChars: 2, words: 4 });
  assert.deepEqual(countReadingUnits("  ... -- !! "), { cjkChars: 0, words: 0 });
});

test("readingMinutes: 혼합 합산 후 올림, 최소 1분, 내용 없으면 null", () => {
  assert.equal(readingMinutes({ cjkChars: 0, words: 0 }), null);
  assert.equal(readingMinutes({ cjkChars: 1, words: 0 }), 1);
  assert.equal(readingMinutes({ cjkChars: CJK_CHARS_PER_MINUTE, words: 0 }), 1);
  assert.equal(readingMinutes({ cjkChars: CJK_CHARS_PER_MINUTE + 1, words: 0 }), 2);
  // 한국어 1.5분 + 영문 1분 = 2.5 → 3분
  assert.equal(
    readingMinutes({ cjkChars: CJK_CHARS_PER_MINUTE * 1.5, words: WORDS_PER_MINUTE }),
    3,
  );
});

test("markdownReadingMinutes: 펜스 코드 블록·이미지·링크 주소·생 HTML 태그는 세지 않는다", () => {
  const prose = "가".repeat(CJK_CHARS_PER_MINUTE); // 정확히 1분
  const code = Array.from({ length: 2000 }, (_, i) => `let value${i} = ${i}`).join("\n");
  const md = [
    prose,
    "",
    "```swift",
    code,
    "```",
    "",
    "~~~",
    code,
    "~~~",
    "",
    "![대체](https://example.com/very/long/image/path.png)",
    '<div class="note" data-long-attribute="attribute words here"></div>',
  ].join("\n");
  assert.equal(markdownReadingMinutes(md), 1);
  // 같은 코드가 본문 글이라면 분량이 크게 늘어난다
  assert.ok((markdownReadingMinutes(`${prose}\n\n${code}`) ?? 0) > 10);
});

test("markdownReadingMinutes: 코드·이미지뿐인 본문은 null(표시 생략)", () => {
  assert.equal(markdownReadingMinutes(""), null);
  assert.equal(markdownReadingMinutes("```c\nint main(void) {}\n```\n\n![](a.png)"), null);
});

test("markdownReadingMinutes: 4칸 들여쓰기 코드와 생 HTML <pre><code>도 세지 않는다", () => {
  const prose = "가".repeat(CJK_CHARS_PER_MINUTE - 1); // + "끝" = 정확히 1분
  const lines = Array.from({ length: 2000 }, (_, i) => `value${i} = ${i}`);
  const indented = lines.map((l) => `    ${l}`).join("\n");
  const rawPre = `<pre><code>${lines.join("\n")}</code></pre>`;
  assert.equal(markdownReadingMinutes(`${prose}\n\n${indented}\n\n${rawPre}\n\n끝`), 1);
});
