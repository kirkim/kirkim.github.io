/**
 * 옛 글 본문 속 "구 Jekyll URL" 링크를 새 글 경로로 바로 잇는 helper.
 *
 * 구 URL로 걸어도 out/의 meta-refresh stub(gen-redirects)이 새 글로 보내 주지만,
 * 한 번 더 거치는 이동을 없애려고 렌더 시점에 href 자체를 새 경로로 바꾼다.
 * 원문 Markdown과 stub은 그대로 둔다(외부에서 들어오는 구 URL은 계속 stub이 처리).
 *
 * 바꾸는 조건(안정적으로 일치하는 것만):
 * - 대상: `https?://kirkim.github.io/...`, `//kirkim.github.io/...`, 루트 상대 `/...`
 *   (http/https 기본 포트는 허용하되 비표준 포트(`:8080` 등)나 계정 정보가 붙은 URL,
 *   다른 호스트, `../` 같은 문서 상대 경로, mailto 등은 손대지 않음)
 * - percent-encoding을 풀고(NFC 정규화) getRedirects()의 source와 **정확히** 같을 때만
 * - query/hash는 그대로 뒤에 붙인다
 * 결과 경로는 post-url.ts의 toExportHref(trailingSlash:true + 세그먼트 인코딩) 규칙을 따른다.
 */

import { toExportHref } from "./post-url.ts";

export interface LegacyRedirect {
  source: string;
  destination: string;
}

export type LegacyLinkResolver = (href: string) => string | null;

const SITE_HOST = "kirkim.github.io";
// URL 파서용 기준 origin. 루트 상대 경로(`/c/...`)를 이 사이트 기준으로 해석한다.
const BASE = `https://${SITE_HOST}`;

/** 경로를 세그먼트 단위로 decode + NFC. 깨진 escape나 `%2F`(세그먼트 안 슬래시)는 null. */
function decodePath(pathname: string): string | null {
  const out: string[] = [];
  for (const seg of pathname.split("/")) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      return null;
    }
    if (decoded.includes("/")) return null;
    out.push(decoded);
  }
  return out.join("/").normalize("NFC");
}

/** href가 이 사이트를 가리키는지 확인하고, 그렇다면 파싱된 URL을 돌려준다. */
function parseSiteUrl(href: string): URL | null {
  const isRootRelative = href.startsWith("/") && !href.startsWith("//");
  const isProtocolRelative = href.startsWith("//");
  const isAbsolute = /^https?:\/\//i.test(href);
  if (!isRootRelative && !isProtocolRelative && !isAbsolute) return null;

  let url: URL;
  try {
    url = new URL(href, BASE);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  // url.host에는 기본 포트가 빠진 형태로 들어온다. 비표준 포트나 계정 정보는 다른 대상으로 본다.
  if (url.host !== SITE_HOST || url.username || url.password) return null;
  return url;
}

export function createLegacyLinkResolver(
  redirects: LegacyRedirect[],
): LegacyLinkResolver {
  const bySource = new Map<string, string>();
  const ambiguous = new Set<string>();
  for (const { source, destination } of redirects) {
    const key = source.normalize("NFC");
    const href = toExportHref(destination);
    const prev = bySource.get(key);
    if (prev !== undefined && prev !== href) ambiguous.add(key);
    bySource.set(key, href);
  }
  // 정규화 후 서로 다른 글로 갈리는 source는 "안정적 일치"가 아니므로 제외
  for (const key of ambiguous) bySource.delete(key);

  return (href: string) => {
    const url = parseSiteUrl(href.trim());
    if (!url) return null;
    const path = decodePath(url.pathname);
    if (path === null) return null;
    const target = bySource.get(path);
    if (target === undefined) return null;
    return target + url.search + url.hash;
  };
}

/** HAST 최소 타입 (외부 타입 패키지 의존 없이 쓰기 위함) */
export interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

/**
 * rehype 플러그인: `<a href>`만 고친다(img/iframe 등 리소스 src는 대상 아님).
 * rehype-raw 뒤에 두면 Markdown 링크와 본문 생 HTML `<a>`가 같은 element로 들어온다.
 * 코드블록/인라인 코드 속 URL은 text 노드라서 자연히 건드리지 않는다.
 */
export function rehypeLegacyLinks(options: { resolve: LegacyLinkResolver }) {
  const { resolve } = options;
  const visit = (node: HastNode) => {
    if (node.type === "element" && node.tagName === "a") {
      const href = node.properties?.href;
      if (typeof href === "string") {
        const next = resolve(href);
        if (next !== null) node.properties!.href = next;
      }
    }
    node.children?.forEach(visit);
  };
  return (tree: HastNode) => {
    visit(tree);
  };
}
