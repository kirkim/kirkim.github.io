import Script from "next/script";
import { buildServiceWorkerRegisterScript } from "@/lib/pwa";

/**
 * 서비스 워커 등록 스크립트. 프로덕션 빌드(정적 export)에서만 렌더링한다.
 * `next dev`에서는 등록하지 않아, 개발 서버의 HMR·최신 응답에 서비스 워커가 끼어들지 않는다.
 * 루트 레이아웃에 한 번만 두므로 문서당 한 번 실행된다.
 */
export function ServiceWorkerRegister() {
  if (process.env.NODE_ENV !== "production") return null;
  return (
    <Script id="service-worker-register" strategy="afterInteractive">
      {buildServiceWorkerRegisterScript()}
    </Script>
  );
}
