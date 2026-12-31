import { buildOfflineHtml } from "@/lib/pwa";

// 서비스 워커가 설치 때 캐시하는 오프라인 안내. 빌드 시 정적 파일 out/offline.html이 된다.
export const dynamic = "force-static";

export function GET() {
  return new Response(buildOfflineHtml(), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
