import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";
import rehypeCodeCopy from "./rehype-code-copy";

/**
 * 레거시 글은 "마크다운 + 생 HTML 혼용"이라 MDX 대신
 * remark/rehype → HTML 파이프라인을 쓴다.
 * - allowDangerousHtml + rehype-raw: 본문의 생 HTML(<h2 align>, <a target> 등)을 그대로 통과
 * - remark-gfm: 표/취소선/자동링크
 * - rehype-highlight: 코드블록 하이라이트(.hljs 클래스)
 */
export async function renderMarkdown(raw: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(rehypeHighlight, { detect: true, ignoreMissing: true })
    .use(rehypeCodeCopy)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(raw);
  return String(file);
}
