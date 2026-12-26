/**
 * 정적 export(out/)에는 next redirects()가 안 먹으므로,
 * 구 Jekyll URL마다 meta-refresh + fallback 링크 stub HTML을 out/ 아래에 생성한다.
 *
 * 매핑은 lib/posts.ts의 getRedirects() 재사용({source: 구 URL, destination: /posts/<slugPath>}).
 * destination을 split해 (a) 대상 export 파일 경로와 (b) 세그먼트 인코딩 URL을 만든다.
 *
 * - refresh/fallback: 루트 상대 경로 (로컬 out/ 서빙에서도 동작)
 * - canonical: production 절대 URL
 * - 세그먼트별 encodeURIComponent (#, ? 등 보존)
 * - 대상 export 파일 누락 / 경로 충돌 / out/ 밖 경로는 실패 처리(wx flag 포함)
 *
 * 독립 페이지(About·Portfolio)의 구 주소(/about.html 등)도 lib/site-pages.ts의
 * getSitePageRedirects()로 같은 검사(대상 존재·out/ 범위·중복·wx)를 거쳐 stub를 만든다.
 *
 * 실행: cd web && node --experimental-strip-types scripts/gen-redirects.ts
 * (package.json postbuild에서 next build 뒤 자동 실행)
 */
import fs from "node:fs";
import path from "node:path";
import { getRedirects } from "../lib/posts.ts";
import { postSegments, toExportHref } from "../lib/post-url.ts";
import { getSitePageRedirects } from "../lib/site-pages.ts";

const OUT_DIR = path.join(process.cwd(), "out");
const SITE_URL = (process.env.SITE_URL ?? "https://kirkim.github.io").replace(
  /\/+$/,
  "",
);

function htmlAttr(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stubHtml(relPath: string, what: string): string {
  const rel = htmlAttr(relPath);
  const abs = htmlAttr(SITE_URL + relPath);
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0; url=${rel}">
<link rel="canonical" href="${abs}">
<title>이동 중…</title>
</head>
<body>
<p>${what} 이동했습니다. 자동으로 이동하지 않으면 <a href="${rel}">여기</a>를 클릭하세요.</p>
</body>
</html>
`;
}

/** 구 URL 하나의 stub를 쓴다. 대상 파일·범위·중복 검사를 글과 페이지가 함께 쓴다. */
function writeStub(
  source: string,
  targetFile: string,
  relPath: string,
  what: string,
  usedPaths: Set<string>,
  problems: string[],
): boolean {
  if (!source.startsWith("/") || source.includes("..")) {
    problems.push(`비정상 source: ${source}`);
    return false;
  }
  if (!fs.existsSync(targetFile)) {
    problems.push(`대상 export 누락: ${source} → ${path.relative(OUT_DIR, targetFile)}`);
    return false;
  }

  // stub 파일 경로 (실제 경로 기준 중복/범위 검증)
  const stubPath = path.resolve(OUT_DIR, source.replace(/^\/+/, ""));
  if (stubPath !== OUT_DIR && !stubPath.startsWith(OUT_DIR + path.sep)) {
    problems.push(`out/ 밖 경로: ${source}`);
    return false;
  }
  if (usedPaths.has(stubPath)) {
    problems.push(`경로 충돌(중복): ${source}`);
    return false;
  }
  usedPaths.add(stubPath);

  try {
    fs.mkdirSync(path.dirname(stubPath), { recursive: true });
    // wx: 이미 있는 export 파일(실제 페이지)을 stub로 덮어쓰지 않는다
    fs.writeFileSync(stubPath, stubHtml(relPath, what), { flag: "wx" });
    return true;
  } catch (e) {
    problems.push(`쓰기 실패(${(e as NodeJS.ErrnoException).code}): ${source}`);
    return false;
  }
}

function main() {
  if (!fs.existsSync(OUT_DIR)) {
    console.error(`[gen-redirects] out/ 없음 (${OUT_DIR}). 먼저 next build 하세요.`);
    process.exit(1);
  }

  const usedPaths = new Set<string>();
  const problems: string[] = [];

  // 1) 글: /posts/<세그먼트...>/
  const redirects = getRedirects();
  let written = 0;
  for (const { source, destination } of redirects) {
    if (!destination.startsWith("/posts/")) {
      problems.push(`비정상 destination: ${destination}`);
      continue;
    }
    // destination(/posts/<a>/<b>/...) → 세그먼트
    const segs = postSegments(destination);
    // (a) 대상 export 파일 (trailingSlash:true → posts/<raw segs>/index.html)
    const targetFile = path.join(OUT_DIR, "posts", ...segs, "index.html");
    // (b) 세그먼트 인코딩 루트 상대 URL
    const relPath = toExportHref(destination);
    if (writeStub(source, targetFile, relPath, "이 글은", usedPaths, problems)) written++;
  }
  console.log(`[gen-redirects] stub 생성: ${written}/${redirects.length}`);

  // 2) 독립 페이지: /<slug>.html → /<slug>/ (한 단계 ASCII 경로)
  const pageRedirects = getSitePageRedirects();
  let pagesWritten = 0;
  for (const { source, destination } of pageRedirects) {
    if (!/^\/[a-z0-9-]+\/$/.test(destination)) {
      problems.push(`비정상 destination: ${destination}`);
      continue;
    }
    const targetFile = path.join(OUT_DIR, destination.slice(1, -1), "index.html");
    if (writeStub(source, targetFile, destination, "이 페이지는", usedPaths, problems)) {
      pagesWritten++;
    }
  }
  console.log(`[gen-redirects] 페이지 stub 생성: ${pagesWritten}/${pageRedirects.length}`);

  if (problems.length) {
    console.error(`[gen-redirects] 실패 ${problems.length}건:`);
    problems.slice(0, 30).forEach((p) => console.error(`  - ${p}`));
    process.exit(1);
  }
}

main();
