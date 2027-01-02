import { buildServiceWorkerSource } from "@/lib/pwa";

// output: "export"에서 빌드 시 정적 파일 out/sw.js로 만든다(사이트 루트라 scope "/"가 가능).
export const dynamic = "force-static";

export function GET() {
  return new Response(buildServiceWorkerSource(), {
    headers: { "Content-Type": "text/javascript; charset=utf-8" },
  });
}
