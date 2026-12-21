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
 * 실행: cd web && node --experimental-strip-types scripts/gen-redirects.ts
 * (package.json postbuild에서 next build 뒤 자동 실행)
 */
import fs from "node:fs";
import path from "node:path";
import { getRedirects } from "../lib/posts.ts";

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

function stubHtml(relPath: string): string {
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
<p>이 글은 이동했습니다. 자동으로 이동하지 않으면 <a href="${rel}">여기</a>를 클릭하세요.</p>
</body>
</html>
`;
}

function main() {
  if (!fs.existsSync(OUT_DIR)) {
    console.error(`[gen-redirects] out/ 없음 (${OUT_DIR}). 먼저 next build 하세요.`);
    process.exit(1);
  }

  const redirects = getRedirects();
  const usedPaths = new Set<string>();
  const problems: string[] = [];
  let written = 0;

  for (const { source, destination } of redirects) {
    if (!source.startsWith("/") || source.includes("..")) {
      problems.push(`비정상 source: ${source}`);
      continue;
    }
    if (!destination.startsWith("/posts/")) {
      problems.push(`비정상 destination: ${destination}`);
      continue;
    }

    // destination(/posts/<a>/<b>/...) → 세그먼트
    const segs = destination
      .replace(/^\/posts\//, "")
      .replace(/\/+$/, "")
      .split("/");

    // (a) 대상 export 파일 (trailingSlash:true → posts/<raw segs>/index.html)
    const targetFile = path.join(OUT_DIR, "posts", ...segs, "index.html");
    if (!fs.existsSync(targetFile)) {
      problems.push(`대상 export 누락: ${source} → ${path.relative(OUT_DIR, targetFile)}`);
      continue;
    }

    // (b) 세그먼트 인코딩 루트 상대 URL
    const relPath = `/posts/${segs.map(encodeURIComponent).join("/")}/`;

    // stub 파일 경로 (실제 경로 기준 중복/범위 검증)
    const stubPath = path.resolve(OUT_DIR, source.replace(/^\/+/, ""));
    if (stubPath !== OUT_DIR && !stubPath.startsWith(OUT_DIR + path.sep)) {
      problems.push(`out/ 밖 경로: ${source}`);
      continue;
    }
    if (usedPaths.has(stubPath)) {
      problems.push(`경로 충돌(중복): ${source}`);
      continue;
    }
    usedPaths.add(stubPath);

    try {
      fs.mkdirSync(path.dirname(stubPath), { recursive: true });
      fs.writeFileSync(stubPath, stubHtml(relPath), { flag: "wx" });
      written++;
    } catch (e) {
      problems.push(`쓰기 실패(${(e as NodeJS.ErrnoException).code}): ${source}`);
    }
  }

  console.log(`[gen-redirects] stub 생성: ${written}/${redirects.length}`);
  if (problems.length) {
    console.error(`[gen-redirects] 실패 ${problems.length}건:`);
    problems.slice(0, 30).forEach((p) => console.error(`  - ${p}`));
    process.exit(1);
  }
}

main();
