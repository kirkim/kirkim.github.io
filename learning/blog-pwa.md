# 블로그 PWA 초안 — 설치 가능하게, 그러나 최소한으로

> 브랜치 `feat/blog-pwa` · 읽는 시간 약 7분
> 참고: [Next.js PWA 가이드](https://nextjs.org/docs/app/guides/progressive-web-apps), [MDN `ServiceWorkerContainer.register()`](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register)

## 1. 이 PR이 하는 일 / 하지 않는 일

| 한다 | 하지 않는다 |
|---|---|
| 홈 화면·데스크톱에 "앱으로 설치" 가능한 조건 갖추기 (manifest + 192/512 아이콘 + 서비스 워커) | 글 본문 오프라인 저장(precache) |
| 오프라인에서 페이지 이동 시 안내 화면 1장 | 푸시 알림 |
| 주소창/제목 표시줄 색(theme-color) | 자체 "설치하세요" 팝업 |

**왜 이렇게 작게?** 서비스 워커는 한 번 설치되면 사용자의 브라우저에 남아 *모든 페이지 요청 사이에 끼어드는 프록시*가 된다. 잘못 만들면 "배포했는데 사용자에겐 옛날 화면이 보이는" 문제가 생기고, 사이트를 지워도 브라우저에 남은 워커가 계속 동작한다. 정적 블로그에서 얻는 이득(설치, 오프라인 안내)에 비해 위험이 크니, 위험한 부분(콘텐츠 캐싱)은 빼고 시작한다.

## 2. PWA의 세 구성 요소

네이티브 앱에 비유하면:

- **Web App Manifest** (`/manifest.webmanifest`) ≈ `Info.plist`. 앱 이름, 아이콘, 시작 URL, `display: "standalone"`(브라우저 UI 없이 앱처럼 열림) 등을 선언하는 JSON.
- **아이콘** — Chrome 설치 조건은 192px·512px PNG. 기존 브랜드 로고(700px)를 축소해 만들었다.
- **서비스 워커** (`/sw.js`) ≈ 앱과 네트워크 사이에 끼는 별도 스레드의 요청 인터셉터. 페이지가 닫혀도 브라우저가 필요할 때 깨워서 `install` / `activate` / `fetch` 이벤트를 보낸다. DOM 접근 불가.

## 3. Next.js에서 각각을 어떻게 만들었나

이 사이트는 `output: "export"`로 **빌드 시 정적 파일만** 만들어 GitHub Pages에 올린다. 서버 코드가 없으므로 모든 것을 빌드 때 파일로 굳혀야 한다.

| 산출물 | 원본 | 방식 |
|---|---|---|
| `out/manifest.webmanifest` | `app/manifest.ts` | Next 메타데이터 파일 규약. 이 파일이 있으면 Next가 **모든 페이지 `<head>`에 `<link rel="manifest">`를 자동으로** 넣는다 |
| `out/sw.js` | `app/sw.js/route.ts` | Route Handler + `dynamic = "force-static"` → 빌드 때 한 번 실행해 결과를 파일로 저장 (기존 `feed.xml`과 같은 패턴) |
| `out/offline.html` | `app/offline.html/route.ts` | 같은 방식 |
| `out/icons/*.png` | `public/icons/` | `public/`은 그대로 복사 |

**왜 `public/sw.js`에 직접 JS를 쓰지 않았나?** 캐시 이름·오프라인 경로 같은 값을 `lib/pwa.ts` 한 곳에서 관리하고, 서비스 워커 본문을 **문자열 생성 함수**로 만들어 Node 테스트에서 가짜 `self`/`caches`/`fetch`를 주입해 실행해 보기 위해서다. (기존 Google 연동 스크립트도 같은 방식으로 테스트한다.)

**왜 `/sw.js`가 루트에 있어야 하나?** 서비스 워커의 기본 제어 범위(scope)는 *스크립트가 있는 폴더 이하*다. `/_next/static/…/sw.js`에 두면 그 아래만 제어한다. 사이트 전체(`scope: "/"`)를 다루려면 루트에 둔다.

## 4. 서비스 워커의 규칙 — "실패했을 때만 끼어든다"

```
fetch 이벤트
 ├─ 페이지 이동(mode === "navigate")이 아님 → 아무것도 안 함 (브라우저 기본 처리)
 │    · Next 클라이언트 이동의 데이터 요청(RSC fetch), 이미지, JS, CSS 전부 여기
 ├─ GET이 아님 / 다른 origin → 아무것도 안 함
 └─ 같은 사이트 페이지 이동
      ├─ 네트워크 응답 성공 → 그대로 반환 (404도 그대로!)
      └─ 네트워크 자체 실패(오프라인) → 캐시된 offline.html
```

핵심 설계 판단:

- **`respondWith`를 부르지 않으면 서비스 워커가 없는 것과 같다.** 그래서 처리하지 않을 요청은 `return`으로 빠져나간다. Next의 클라이언트 라우팅(링크를 누르면 전체 새로고침 없이 데이터만 받아 화면 교체)이 쓰는 요청은 `navigate`가 아니므로 전혀 건드리지 않는다.
- **404는 "실패"가 아니다.** `fetch()`는 HTTP 404에도 정상 resolve한다. 네트워크가 끊겼을 때만 reject된다. 그래서 `.catch`에서만 오프라인 안내를 준다 → GitHub Pages의 `404.html`도 그대로 보인다.
- **Navigation Preload**: 서비스 워커가 잠들어 있으면 깨우는 동안 페이지 요청이 대기한다. `navigationPreload.enable()`을 켜면 브라우저가 워커 기동과 **동시에** 네트워크 요청을 보내고, 워커는 `event.preloadResponse`로 그 결과를 받는다. 모든 이동에 끼어드는 워커의 지연 비용을 줄이는 장치.

### 캐시 관리 — 이 사이트 것만

- `install`: `kirkim-offline-v1` 캐시에 `/offline.html` **딱 하나만** 저장. `cache: "reload"`로 브라우저 HTTP 캐시가 아닌 네트워크 최신본을 받는다.
- `activate`: 이름이 `kirkim-offline-`로 시작하면서 현재 버전이 아닌 캐시만 삭제. Cache Storage는 origin 단위로 공유되므로, 접두사 없이 "현재 것 빼고 다 지우기"를 하면 같은 origin의 다른 코드가 만든 캐시까지 날린다.
- 오프라인 안내 내용을 바꾸면 `lib/pwa.ts`의 `cacheVersion`을 올린다 → `sw.js` 바이트가 바뀜 → 브라우저가 새 워커로 인식해 재설치.
- `skipWaiting()` + `clients.claim()`: 새 워커가 대기 없이 즉시 활성화되고 열린 탭도 바로 제어. **콘텐츠를 캐싱하지 않기 때문에** 옛 워커와 새 페이지가 섞여도 문제가 없어 쓸 수 있는 선택이다. (콘텐츠 precache를 한다면 신중해야 한다.)

## 5. 오프라인 안내가 "독립 HTML"인 이유

일반 Next 페이지로 만들면 HTML이 `/_next/static/…`의 CSS·JS·폰트를 참조한다. 오프라인에선 그것들을 받을 수 없어 **스타일 없는 화면**이 된다. 그래서 인라인 `<style>`만 쓰는 HTML 한 장으로 만들었다(다크 모드는 `prefers-color-scheme`). `noindex`로 검색 노출도 막았다.

서비스 워커가 이 HTML을 **원래 요청 주소의 응답으로** 돌려주므로 주소창은 `/about/` 같은 원래 주소 그대로다. 그래서 "다시 시도" 링크는 `href=""`(현재 주소 다시 열기)로 충분하다.

## 6. 등록은 프로덕션 빌드에서만

```tsx
// app/_components/ServiceWorkerRegister.tsx
if (process.env.NODE_ENV !== "production") return null;
```

- **`next dev`에서 등록하지 않는 이유**: 개발 서버는 HMR(파일 저장 시 즉시 반영)로 계속 새 응답을 주는데, 서비스 워커가 끼면 디버깅이 헷갈린다. 일단 등록되면 dev 서버를 꺼도 브라우저에 남는다.
- **`useEffect` 대신 `next/script` 인라인 스크립트**: 이 프로젝트는 `useEffect` 기본 금지 규칙이 있고, 등록은 React 상태와 무관한 일회성 작업이다. 루트 레이아웃은 클라이언트 이동 때 다시 마운트되지 않으므로 문서당 한 번 실행된다.
- **`load` 이후 등록**: 워커 설치(offline.html 다운로드)가 첫 화면 로딩과 대역폭을 다투지 않게 한다. 이미 load가 끝났으면 즉시 등록.
- **`updateViaCache: "none"`**: GitHub Pages는 정적 파일에 캐시 헤더(`max-age=600`)를 붙인다. 이 옵션이 없으면 브라우저가 업데이트 확인 때 HTTP 캐시에 남은 옛 `sw.js`를 볼 수 있다.
- 등록 실패는 `.catch(() => {})`로 삼킨다. PWA는 **점진적 향상**(없어도 사이트는 정상)이어야 하므로.

## 7. 그 밖의 메타데이터

- `viewport.themeColor`: 라이트/다크 바탕 토큰(`#faf9f5` / `#191b1b`)을 미디어 쿼리별로. Next 16에서는 `metadata`가 아니라 별도 `viewport` export에 둔다.
- `icons.apple`: iOS "홈 화면에 추가" 아이콘. iOS Safari는 manifest 아이콘보다 `apple-touch-icon`을 우선 본다.
- 아이콘 `purpose: "any"`만 선언: Android의 maskable 아이콘은 가운데 80% 원 안이 안전 영역인데, 이 로고는 글자가 가장자리까지 차 있어 잘린다.

## 8. 검증한 것

- 단위 테스트(`lib/pwa.test.ts`, vm 샌드박스): manifest 필드, install 캐시 내용, activate의 접두사 기반 정리(타 캐시 보존), fetch 분기(RSC·이미지·POST·외부 origin 무간섭, 온라인 404 그대로, preload 우선, 네트워크 실패 시만 안내), 등록 스크립트 시점, 오프라인 HTML 독립성.
- 실제 Chrome(정적 out/ 서빙): 워커 activated·페이지 제어, 캐시에 `/offline.html`만, 온라인 404 그대로, 클라이언트 이동·데이터 요청 정상, 서버를 내렸을 때 원래 주소에 안내 표시, 복구 후 "다시 시도"로 원래 페이지.
- `next dev` HTML에는 등록 스크립트 없음.

## 9. 남은 고민

- 정말 글을 오프라인으로 읽게 하려면(최근 읽은 글 캐싱 등) 업데이트 전략·용량 한도·캐시 무효화를 별도로 설계해야 한다.
- 서비스 워커를 **없애야** 할 때는 파일을 지우는 게 아니라, 모든 캐시를 지우고 `self.registration.unregister()`하는 "킬 스위치" `sw.js`를 같은 경로에 배포해야 한다(파일이 404가 되면 기존 워커는 그대로 남는다).
