/**
 * 본문 검색 색인용 Markdown → 평문 변환. 렌더링 파이프라인(lib/markdown.ts)과 독립된,
 * "검색에 쓸 글자만 남기는" 가벼운 정규식 변환이다. 화면에 그대로 보여 줄 HTML을 만들지 않는다.
 *
 * 제외: front matter(호출 전에 이미 제거), 펜스 코드 블록(```/~~~), <script>/<style> 내용,
 *       HTML 태그 자체, 이미지, 링크 주소, Markdown 기호
 * 유지: 문단·제목·목록·표의 글자, 인라인 코드(`x`)의 글자, 링크 텍스트 (이미지는 대체 텍스트까지 제외)
 *
 * 밑줄(`_`)은 지우지 않는다. `use_actor`, `size_t`, `__init__` 같은 식별자를 그대로 찾아야 하고,
 * `_강조_`처럼 강조 표기로 남아도 부분 문자열 검색이라 "강조"는 여전히 찾힌다.
 * `*`, `~`, `` ` ``, `|`는 식별자에 쓰이지 않으므로 공백으로 바꾼다. `\_` 같은 Markdown 이스케이프는 푼다.
 *
 * 코드 블록을 빼는 이유: 본문 원문 약 0.93MB 중 코드가 절반 이상이라, 넣으면 색인 크기가
 * 두 배 이상 커지는데 검색 결과 품질(코드 토큰이 많은 글로 쏠림)은 오히려 나빠진다.
 */

const ENTITIES: Record<string, string> = {
  nbsp: " ",
  lt: "<",
  gt: ">",
  amp: "&",
  quot: '"',
  apos: "'",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === "#") {
      const code =
        name[1] === "x" || name[1] === "X"
          ? parseInt(name.slice(2), 16)
          : parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : whole;
    }
    return ENTITIES[name.toLowerCase()] ?? whole;
  });
}

export function markdownToSearchText(markdown: string): string {
  return decodeEntities(
    markdown
      .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, " ")
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/^\s{0,3}(#{1,6}|>+|[-*+]|\d+\.)\s+/gm, "")
      .replace(/\\([\\`*_{}\[\]()#+\-.!|~<>])/g, "$1")
      .replace(/[*~`|]+/g, " "),
  )
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}
