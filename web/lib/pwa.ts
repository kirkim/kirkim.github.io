import { siteConfig } from "./site-config.ts";

/**
 * PWA(설치 가능한 웹앱) 설정과, 빌드 시 정적 파일로 굳힐 문자열 생성기를 모아 둔 곳.
 *
 * 범위: 설치 조건(manifest + 아이콘 + 서비스 워커)과 "오프라인 안내 1장"만.
 * 글 본문 오프라인 저장, 푸시 알림, 자체 설치 팝업은 하지 않는다.
 *
 * 서비스 워커 원칙:
 * - 온라인이면 모든 요청은 네트워크 그대로(404 포함 응답을 바꾸지 않는다).
 * - 페이지 이동(navigate) 요청이 네트워크 오류로 실패했을 때만 캐시된 오프라인 안내를 돌려준다.
 * - Next 클라이언트 이동의 데이터 요청(RSC fetch), 이미지·스크립트 등 하위 리소스는 가로채지 않는다.
 * - 캐시는 이 사이트 접두사(`CACHE_PREFIX`)로 시작하는 것만 만들고 지운다.
 */
export const pwa = {
  /** 서비스 워커 파일 경로. scope `/`를 가지려면 사이트 루트에 있어야 한다. */
  serviceWorkerPath: "/sw.js",
  scope: "/",
  /** 오프라인 안내 페이지. 외부 CSS/JS 없이 혼자 그려지는 HTML 한 장이다. */
  offlinePath: "/offline.html",
  /** 이 사이트가 소유하는 캐시 이름 접두사. 다른 접두사의 캐시는 건드리지 않는다. */
  cachePrefix: "kirkim-offline-",
  /** 오프라인 안내 내용이 바뀌면 올린다 → 새 캐시를 만들고 이전 버전을 지운다. */
  cacheVersion: "v1",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
  ],
  /** globals.css 디자인 토큰과 맞춘 색 (라이트 / 다크 바탕) */
  colors: {
    lightBackground: "#faf9f5",
    darkBackground: "#191b1b",
  },
} as const;

export const CACHE_NAME = `${pwa.cachePrefix}${pwa.cacheVersion}`;

/** `app/manifest.ts`가 돌려줄 Web App Manifest 내용 */
export function buildManifest() {
  return {
    id: "/",
    name: `${siteConfig.title} 개발 블로그`,
    short_name: siteConfig.title,
    description: siteConfig.description,
    lang: siteConfig.lang,
    start_url: "/",
    scope: pwa.scope,
    display: "standalone" as const,
    background_color: pwa.colors.lightBackground,
    theme_color: pwa.colors.lightBackground,
    // 로고가 가장자리까지 차 있어 maskable 안전 영역(가운데 80%)에 맞지 않으므로 "any"만 선언한다
    icons: pwa.icons.map((icon) => ({ ...icon, purpose: "any" as const })),
  };
}

/**
 * 루트 레이아웃이 프로덕션 빌드에서만 넣는 등록 스크립트.
 * 첫 화면 로딩과 경쟁하지 않도록 load 이후에 등록하고, 실패해도 사이트 동작에는 영향이 없게 삼킨다.
 * `updateViaCache: "none"`: 브라우저 HTTP 캐시를 거치지 않고 sw.js 변경을 확인한다.
 */
export function buildServiceWorkerRegisterScript(): string {
  const config = JSON.stringify({ url: pwa.serviceWorkerPath, scope: pwa.scope });
  return `(function (config) {
  if (!("serviceWorker" in navigator)) return;
  function register() {
    navigator.serviceWorker
      .register(config.url, { scope: config.scope, updateViaCache: "none" })
      .catch(function () {});
  }
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
})(${config});`;
}

/**
 * `out/sw.js`가 될 서비스 워커 본문. 번들러를 거치지 않는 정적 파일이라 ES5 수준 문법만 쓴다.
 */
export function buildServiceWorkerSource(): string {
  const config = JSON.stringify({
    cacheName: CACHE_NAME,
    cachePrefix: pwa.cachePrefix,
    offlinePath: pwa.offlinePath,
  });
  return `// ${siteConfig.title} 서비스 워커: 오프라인일 때 페이지 이동에만 안내 페이지를 보여 준다.
// 생성 원본: web/lib/pwa.ts (직접 수정하지 말 것)
var config = ${config};

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(config.cacheName)
      .then(function (cache) {
        // HTTP 캐시가 아닌 네트워크에서 최신 안내 페이지를 받아 둔다
        return cache.add(new Request(config.offlinePath, { cache: "reload" }));
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (names) {
        return Promise.all(
          names
            .filter(function (name) {
              return name.indexOf(config.cachePrefix) === 0 && name !== config.cacheName;
            })
            .map(function (name) {
              return caches.delete(name);
            })
        );
      })
      .then(function () {
        // 서비스 워커 시작을 기다리는 동안 이동 요청을 미리 보내 지연을 줄인다
        if (self.registration.navigationPreload) {
          return self.registration.navigationPreload.enable();
        }
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  // 페이지 이동만 다룬다. RSC 데이터·이미지·스크립트 등은 respondWith 없이 브라우저 기본 처리로 둔다.
  if (request.mode !== "navigate" || request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    Promise.resolve(event.preloadResponse)
      .then(function (preloaded) {
        // 서버가 준 응답(404 포함)은 그대로 돌려준다
        return preloaded || fetch(request);
      })
      .catch(function () {
        // 네트워크 자체가 실패했을 때만 오프라인 안내
        return caches.open(config.cacheName).then(function (cache) {
          return cache.match(config.offlinePath);
        }).then(function (cached) {
          return cached || Response.error();
        });
      })
  );
});
`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * 오프라인 안내 HTML. 오프라인에서는 `_next/static`의 CSS·폰트를 받을 수 없으므로
 * 스타일을 모두 인라인으로 넣은 독립 문서로 만든다(다크 모드는 OS 설정을 따른다).
 */
export function buildOfflineHtml(): string {
  const title = escapeHtml(`오프라인 · ${siteConfig.title}`);
  const { lightBackground, darkBackground } = pwa.colors;
  return `<!DOCTYPE html>
<html lang="${escapeHtml(siteConfig.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="${lightBackground}">
<title>${title}</title>
<style>
:root { --bg: ${lightBackground}; --fg: #243028; --muted: #5f695e; --line: #deded5; --accent: #42694f; color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { --bg: ${darkBackground}; --fg: #e6e9df; --muted: #aab3a9; --line: #353b36; --accent: #a1c7a7; } }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--bg); color: var(--fg); font-family: system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif; }
main { max-width: 32rem; }
.eyebrow { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .08em; color: var(--accent); }
h1 { margin: 12px 0 0; font-size: 28px; line-height: 1.3; word-break: keep-all; }
p.body { margin: 16px 0 0; line-height: 1.7; color: var(--muted); word-break: keep-all; }
a { display: inline-flex; align-items: center; min-height: 44px; margin-top: 24px; padding: 0 16px; border: 1px solid var(--accent); border-radius: 6px; color: var(--accent); font-weight: 600; font-size: 14px; text-decoration: none; }
a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
</style>
</head>
<body>
<main>
<p class="eyebrow">OFFLINE</p>
<h1>인터넷에 연결되어 있지 않습니다</h1>
<p class="body">이 페이지를 불러오려면 네트워크 연결이 필요합니다. 연결을 확인한 뒤 다시 시도해 주세요.</p>
<a href="">다시 시도</a>
</main>
</body>
</html>
`;
}
