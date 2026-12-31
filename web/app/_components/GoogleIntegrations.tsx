import Script from "next/script";
import { buildGoogleIntegrationsScript } from "@/lib/google-integrations";

/**
 * GA4·AdSense 로더. 루트 레이아웃에 한 번만 둔다.
 * 루트 레이아웃은 클라이언트 이동 때 다시 마운트되지 않으므로 문서당 한 번 실행된다.
 * 운영 origin 판별과 중복 방지는 lib/google-integrations.ts의 인라인 스크립트가 맡는다.
 */
export function GoogleIntegrations() {
  return (
    <Script id="google-integrations" strategy="afterInteractive">
      {buildGoogleIntegrationsScript()}
    </Script>
  );
}
