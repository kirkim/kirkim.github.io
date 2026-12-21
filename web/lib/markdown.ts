import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";
import rehypeCodeCopy from "./rehype-code-copy.ts";
import { getRedirects } from "./posts.ts";
import { createLegacyLinkResolver, rehypeLegacyLinks } from "./legacy-links.ts";

// 구 URL → 새 경로 resolver는 글 목록이 바뀌지 않는 빌드 동안 한 번만 만든다
let legacyResolver: ReturnType<typeof createLegacyLinkResolver> | null = null;
function getLegacyResolver() {
  legacyResolver ??= createLegacyLinkResolver(getRedirects());
  return legacyResolver;
}

/** 글 목차 한 줄. id는 본문 heading의 실제 id와 같다. */
export interface TocItem {
  /** 2~6 (h2~h6) */
  depth: number;
  id: string;
  text: string;
}

/** 목차에 필요한 만큼만 쓰는 hast 노드 모양 */
interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: { id?: unknown };
  children?: HastNode[];
}

const TOC_HEADING = /^h([2-6])$/;

function textOf(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(textOf).join("");
}

/**
 * rehype-slug 뒤에서 h2~h6을 모은다. id를 새로 만들지 않고
 * rehype-slug가 붙였거나 원문에 있던 id를 그대로 읽으므로 링크와 본문이 항상 일치한다.
 * - id나 글자가 비어 있는 heading은 링크할 수 없어 건너뛴다.
 * - 해시 이동은 같은 id를 가진 "첫 요소"로 가므로, 문서 순서대로 모든 요소의 id를 기록하고
 *   앞선 요소(div, 빈 heading 등)가 이미 가진 id의 heading은 빼낸다. HTML은 바꾸지 않는다.
 * toc가 없으면(HTML만 필요한 호출) transformer를 돌려주지 않아 순회 자체를 건너뛴다.
 */
function rehypeCollectToc(toc?: TocItem[]) {
  return () => {
    if (!toc) return;
    return (tree: HastNode) => {
      const seen = new Set<string>();
      const walk = (node: HastNode) => {
        const id = node.properties?.id;
        if (typeof id === "string" && id && !seen.has(id)) {
          seen.add(id);
          const level = TOC_HEADING.exec(node.tagName ?? "");
          const text = level ? textOf(node).replace(/\s+/g, " ").trim() : "";
          if (level && text) toc.push({ depth: Number(level[1]), id, text });
        }
        node.children?.forEach(walk);
      };
      walk(tree);
    };
  };
}

/**
 * 레거시 글은 "마크다운 + 생 HTML 혼용"이라 MDX 대신
 * remark/rehype → HTML 파이프라인을 쓴다.
 * - allowDangerousHtml + rehype-raw: 본문의 생 HTML(<h2 align>, <a target> 등)을 그대로 통과
 * - remark-gfm: 표/취소선/자동링크
 * - rehype-slug: heading id 부여(원문에 id가 있으면 보존)
 * - rehype-highlight: 코드블록 하이라이트(.hljs 클래스)
 * - rehypeLegacyLinks: 본문 속 구 Jekyll 글 URL을 새 글 경로로 직접 연결
 *   (rehype-raw 뒤라 Markdown 링크와 생 HTML <a>를 함께 처리)
 * - rehypeCodeCopy: 코드블록에 복사 버튼 부착
 * toc 배열을 넘기면 rehype-slug 뒤에서 목차를 모은다. 수집은 트리를 읽기만 한다.
 */
async function renderHtml(raw: string, toc?: TocItem[]): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeLegacyLinks, { resolve: getLegacyResolver() })
    .use(rehypeSlug)
    .use(rehypeCollectToc(toc))
    .use(rehypeHighlight, { detect: true, ignoreMissing: true })
    .use(rehypeCodeCopy)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(raw);
  return String(file);
}

export async function renderMarkdown(raw: string): Promise<string> {
  return renderHtml(raw);
}

/** 글 상세용. 본문 HTML은 renderMarkdown과 같고, heading 목차를 함께 돌려준다. */
export async function renderMarkdownWithToc(
  raw: string,
): Promise<{ html: string; toc: TocItem[] }> {
  const toc: TocItem[] = [];
  const html = await renderHtml(raw, toc);
  return { html, toc };
}
