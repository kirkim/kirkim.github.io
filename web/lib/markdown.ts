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

/**
 * 레거시 글은 "마크다운 + 생 HTML 혼용"이라 MDX 대신
 * remark/rehype → HTML 파이프라인을 쓴다.
 * - allowDangerousHtml + rehype-raw: 본문의 생 HTML(<h2 align>, <a target> 등)을 그대로 통과
 * - remark-gfm: 표/취소선/자동링크
 * - rehype-highlight: 코드블록 하이라이트(.hljs 클래스)
 * - rehypeLegacyLinks: 본문 속 구 Jekyll 글 URL을 새 글 경로로 직접 연결
 *   (rehype-raw 뒤라 Markdown 링크와 생 HTML <a>를 함께 처리)
 */
export async function renderMarkdown(raw: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeLegacyLinks, { resolve: getLegacyResolver() })
    .use(rehypeSlug)
    .use(rehypeHighlight, { detect: true, ignoreMissing: true })
    .use(rehypeCodeCopy)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(raw);
  return String(file);
}
