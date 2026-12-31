/**
 * 본문 검색 색인용 Markdown → 평문 변환.
 * 글 화면을 만드는 lib/markdown.ts와 **같은 파싱 단계**(remark-parse → remark-gfm → remark-rehype →
 * rehype-raw)로 HTML 트리(hast)를 만든 뒤, 화면에 글자로 보이는 텍스트 노드만 모은다.
 * HTML 문자열을 만들거나 하이라이트·링크 변환을 하지는 않는다.
 *
 * 정규식으로 `<...>`를 지우지 않는 이유: 인라인 코드 속 `<limits.h>`, `$<`, `a < b > c` 같은
 * 글자가 태그로 오인돼 화면에 보이는 본문이 색인에서 빠졌다. 트리에서는 Markdown 파서가 이미
 * "진짜 HTML 태그"와 "글자 `<`"를 구분해 두므로 그 판단을 그대로 따른다.
 *
 * 제외: front matter(호출 전에 이미 제거), 펜스 코드 블록(```/~~~ — 줄 맨 앞 펜스는 생 HTML 블록 안에서
 *       글자로 보이는 것 포함, 리스트 안 들여쓴 펜스는 코드 블록으로 렌더링될 때), `script`/`style`/`template` 내용,
 *       HTML 주석, 태그와 속성, 이미지(대체 텍스트 포함), 링크 주소, Markdown 기호
 * 유지: 문단·제목·목록·표의 글자, 인라인 코드(`x`)의 글자, 링크 텍스트, 엔티티는 풀린 글자로
 *
 * 밑줄(`_`) 식별자(`use_actor`, `size_t`, `__init__`)는 글자 그대로 남는다. `_강조_` 표기는 밑줄을
 * 되살려 `_private`도 찾히고, 부분 문자열 검색이라 "강조"도 여전히 찾힌다.
 *
 * 코드 블록을 빼는 이유: 본문 원문 약 0.93MB 중 코드가 절반 이상이라, 넣으면 색인 크기가
 * 두 배 이상 커지는데 검색 결과 품질(코드 토큰이 많은 글로 쏠림)은 오히려 나빠진다.
 */
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";

/** 텍스트 수집에 필요한 만큼만 쓰는 hast 노드 모양 */
interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  children?: HastNode[];
  position?: { start: { offset?: number }; end: { offset?: number } };
}

/**
 * 안의 글자를 색인하지 않는 요소. `pre`는 isFencedPre로 따로 판단한다.
 */
const SKIPPED = new Set(["script", "style", "template", "noscript", "img"]);

/**
 * 앞뒤 글자와 붙으면 다른 단어가 되는 요소. 생 HTML `<td>a</td><td>b</td>`처럼
 * 사이에 공백 텍스트가 없어도 단어가 합쳐지지 않게 경계에 공백을 넣는다.
 * 그 밖의 요소(strong, em, code, a, span …)는 단어 중간에 올 수 있어 공백을 넣지 않는다.
 */
const BLOCK = new Set([
  "address", "article", "aside", "blockquote", "br", "caption", "dd", "details", "div", "dl",
  "dt", "figcaption", "figure", "footer", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr",
  "li", "main", "nav", "ol", "p", "section", "summary", "table", "tbody", "td", "tfoot", "th",
  "thead", "tr", "ul",
]);

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw);

/**
 * `_private, trailing_`처럼 밑줄로 시작·끝나는 식별자는 Markdown에서 `_..._` 강조로 파싱돼
 * 밑줄이 사라진다. 식별자를 그대로 찾을 수 있게 밑줄 강조(em `_`, strong `__`)는 원문 위치에서
 * 표기를 읽어 앞뒤에 되살린다. `*` 강조나 생 HTML `<em>`은 표기가 `_`가 아니라 그대로 둔다.
 */
function underscoreMarker(node: HastNode, source: string): string {
  const width = node.tagName === "em" ? 1 : node.tagName === "strong" ? 2 : 0;
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (!width || start === undefined || end === undefined) return "";
  const open = source.slice(start, start + width);
  const close = source.slice(end - width, end);
  return open === "_".repeat(width) && close === open ? open : "";
}

/**
 * Markdown 펜스(```/~~~)에서 나온 `pre`인지 원문 시작 위치로 판별한다.
 * - 리스트 안에 들여쓴 펜스처럼 maskFences가 못 덮은 펜스도 화면에서 코드 블록이므로 제외한다.
 *   단, 닫는 표기가 있는 펜스만 제외한다(이전 정규식과 같은 조건). 닫히지 않은 펜스는 뒤의 본문 전체를
 *   삼키므로 빼면 문단이 통째로 사라진다.
 * - 4칸 들여쓰기 때문에 `pre`가 된 본문(리스트 안 들여쓴 표 등)과 생 HTML `<pre>`는 이전 변환도
 *   색인했던 글자라 그대로 수집한다.
 */
function isFencedPre(node: HastNode, source: string): boolean {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) return false;
  const open = /^[ \t]*(```|~~~)/.exec(source.slice(start, start + 64));
  // 닫는 표기 없이 글 끝까지 이어진 펜스(원문 실수)는 이전 변환처럼 색인한다
  return open !== null && source.slice(start, end).trimEnd().endsWith(open[1]);
}

function collect(node: HastNode, source: string, out: string[], skipAllPre = false): void {
  if (node.type === "text") {
    out.push(node.value ?? "");
    return;
  }
  // 주석·doctype 등은 children이 없어 자연히 빠진다
  if (node.type === "element") {
    const tag = node.tagName ?? "";
    if (SKIPPED.has(tag) || (tag === "pre" && (skipAllPre || isFencedPre(node, source)))) return;
    if (BLOCK.has(tag)) {
      out.push(" ");
      node.children?.forEach((c) => collect(c, source, out, skipAllPre));
      out.push(" ");
      return;
    }
    const marker = underscoreMarker(node, source);
    if (marker) {
      out.push(marker);
      node.children?.forEach((c) => collect(c, source, out, skipAllPre));
      out.push(marker);
      return;
    }
  }
  node.children?.forEach((c) => collect(c, source, out, skipAllPre));
}

/**
 * 줄 맨 앞에서 여는 펜스 코드 블록. 닫는 줄은 CommonMark처럼 0~3칸 들여쓰기를 허용하고,
 * 여는 표기와 같은 기호로 같거나 더 긴 표기(예: ```로 열고 ````로 닫기) 뒤에 공백만 있는 줄로 한정한다(이전 정규식은 맨 앞 표기만 닫는 줄로 봐서
 * ` ``` `처럼 1칸 들여쓴 닫는 줄을 놓쳤고, 그 줄이 새 펜스를 열어 뒤 본문이 코드로 밀렸다).
 */
const FENCE = /^((`|~)\2{2,})[^\n]*\n[\s\S]*?^ {0,3}\1\2*[ \t]*\r?$/gm;
/** 사용자 글에 나오지 않는 사설 영역 문자. 펜스 자리를 채웠다가 마지막에 공백으로 바꾼다. */
const MASK = "\uE000";

/**
 * 펜스 코드 블록을 파싱 전에 MASK로 덮는다. `<h4>…</h4>` 바로 다음 줄처럼 생 HTML 블록 안에 놓인 펜스는
 * Markdown 코드 블록(`pre`)이 되지 않고 화면에 글자로 보이지만, 내용은 코드 예제라 색인하지 않는다.
 * - 줄바꿈은 남기고 나머지 글자를 한 글자씩(UTF-16 단위) 바꾸므로 길이·오프셋이 그대로라
 *   underscoreMarker의 원문 위치 계산이 맞는다.
 * - 공백이 아닌 글자로 채워 빈 줄이 생기지 않으므로, 생 HTML 블록이 중간에 끊겨 뒤 문단의
 *   해석이 화면과 달라지는 일이 없다.
 */
function maskFences(markdown: string): string {
  return markdown.replace(FENCE, (block) => block.replace(/[^\n]/g, MASK));
}

export interface MarkdownTextOptions {
  /**
   * true면 펜스뿐 아니라 화면에서 코드 블록이 되는 모든 `pre`(4칸 들여쓰기 코드, 생 HTML `<pre>`)도 뺀다.
   * 읽기 시간용. 검색 색인은 기본값(false)으로 기존 결과를 그대로 유지한다.
   */
  excludeAllCodeBlocks?: boolean;
}

export function markdownToSearchText(
  markdown: string,
  { excludeAllCodeBlocks = false }: MarkdownTextOptions = {},
): string {
  const source = maskFences(markdown);
  const tree = processor.runSync(processor.parse(source)) as HastNode;
  const out: string[] = [];
  collect(tree, source, out, excludeAllCodeBlocks);
  return out
    .join("")
    .replaceAll(MASK, " ")
    // 생 HTML 블록 안 들여쓴 펜스처럼 글자로만 남은 펜스 표기는 이전 변환처럼 기호만 지운다
    .replace(/`{3,}|~{3,}/g, " ")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}
