import { siteConfig } from "./site-config.ts";

/**
 * 구 Jekyll 사이트에서 쓰던 Google 연동 값(AdSense·GA4·Search Console)을 그대로 옮겨 둔 곳.
 * 값의 출처:
 * - GA4 측정 ID: `_includes/analytics.html`의 gtag config, `_config.yml`의 `google_analytics`
 * - AdSense publisher: `_includes/post.html`의 `data-ad-client`, 루트 `ads.txt`·`sellers.json`
 * - Search Console meta: `_includes/head.html`의 `google-site-verification`
 *   (HTML 파일 방식 `google87dfc2bdd7c17fe1.html`은 `public/`에 바이트 그대로 복사)
 * 새 계정·광고 단위(slot) ID를 추정해 넣지 않는다. 구 템플릿에는 유효한 `data-ad-slot`이 없다.
 */
export const googleIntegrations = {
  /** 외부 태그를 실제로 로드할 운영 origin. 로컬·PR 미리보기에서는 아무 요청도 보내지 않는다. */
  productionOrigin: new URL(siteConfig.url).origin,
  ga4MeasurementId: "G-KLR94SHST5",
  adsenseClient: "ca-pub-7828371634863384",
  searchConsoleVerification: "Ixhfok8XbSdPz2TKvzqpCROQE2Qlwd_8foTE_R68FIQ",
};

/**
 * 루트 레이아웃에 한 번 넣는 인라인 스크립트 본문.
 *
 * 정적 export라 운영과 PR 미리보기가 같은 HTML을 쓰므로, 빌드 시점이 아니라
 * 브라우저에서 `location.origin`을 보고 운영일 때만 로더를 붙인다.
 * - GA4: `gtag('config')` 1회. 그 기본 page_view가 첫 화면을 세고, 이후 클라이언트 이동은
 *   GA4 향상된 측정의 "브라우저 기록 이벤트 기반 페이지 변경"에 맡긴다(자체 page_view 없음).
 * - AdSense: 공식 head 코드와 같은 로더 1회(`?client=`, `crossorigin="anonymous"`).
 *   광고 단위 `<ins>`는 넣지 않는다.
 * 같은 문서에서 두 번 실행돼도 로더가 중복되지 않도록 전역 플래그로 막는다.
 */
export function buildGoogleIntegrationsScript(): string {
  const { productionOrigin, ga4MeasurementId, adsenseClient } = googleIntegrations;
  const config = JSON.stringify({
    origin: productionOrigin,
    measurementId: ga4MeasurementId,
    gtagSrc: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4MeasurementId)}`,
    adsenseSrc: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClient)}`,
  });

  return `(function (config) {
  if (location.origin !== config.origin) return;
  if (window.__kirkimGoogleLoaded) return;
  window.__kirkimGoogleLoaded = true;

  function loadScript(src, crossOrigin) {
    var script = document.createElement("script");
    script.async = true;
    if (crossOrigin) script.crossOrigin = crossOrigin;
    script.src = src;
    document.head.appendChild(script);
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", config.measurementId);
  loadScript(config.gtagSrc);

  loadScript(config.adsenseSrc, "anonymous");
})(${config});`;
}
