# PR #17 — 구 Jekyll의 Google 연동(광고·분석·소유권)을 Next.js로 옮기기

[PR #17](https://github.com/kirkim/kirkim.github.io/pull/17) · 구현 커밋 [`b372316`](https://github.com/kirkim/kirkim.github.io/commit/b37231659fcc5081e43ace7002354fb60386b79e)
구 사이트의 Google 소유권 확인과 GA4·AdSense 설정을 옮겼다. 광고와 분석 스크립트는 운영 주소에서만 로드한다.

## 0. 먼저 알아둘 개념

- **정적 export와 `public/`** — 이 사이트는 `output: "export"`로 빌드되어 `out/` 폴더에 HTML과 정적 자산을 생성한다. `web/public/`의 파일도 빌드할 때 `out/`으로 복사된다. 즉 `public/ads.txt`는 `https://kirkim.github.io/ads.txt`라는 루트 주소로 나간다. 검색엔진과 광고 네트워크는 이 정해진 위치의 파일을 읽으므로, 파일 이름과 위치가 곧 설정이다.
- **Search Console 소유권 확인 두 방식** — 하나는 `<meta name="google-site-verification">` 태그를 `<head>`에 두는 방식이고, 다른 하나는 Google이 준 이름의 HTML 파일을 루트에 두는 방식이다. 이 PR은 기존 두 방식을 모두 유지했다. [Search Console 도움말](https://support.google.com/webmasters/answer/9008080?hl=en)
- **AdSense `ads.txt`** — 광고 지면을 파는 쪽이 "이 도메인의 광고는 이 퍼블리셔가 판다"고 루트의 `ads.txt`에 적어 두는 파일이다. 구 사이트 파일을 바이트 그대로 옮겼다.
- **루트 레이아웃과 hydration** — 브라우저의 React는 미리 생성된 HTML에 이벤트 처리 기능을 연결한다. 이 과정을 hydration이라 한다. `next/script`의 `afterInteractive`는 hydration이 일부 진행된 뒤 스크립트를 넣는다. 루트 레이아웃은 사이트 내부 이동에도 유지된다. [Next.js Script 문서](https://nextjs.org/docs/app/api-reference/components/script)
- **GA4 향상된 측정** — GA4 속성에서 "브라우저 기록 이벤트 기반 페이지 변경"을 켜 두면, 클라이언트 이동(`history.pushState`)도 페이지 조회로 센다. 별도의 이동 이벤트는 추가하지 않았다. [GA4 페이지뷰 안내](https://developers.google.com/analytics/devguides/collection/ga4/views?client_type=gtag&hl=en)
- **AdSense 계정 Auto ads와 수동 광고 단위** — 구글이 페이지를 보고 광고 자리를 자동으로 고르는 방식이 Auto ads이고, `<ins>` 태그와 slot ID로 자리를 직접 지정하는 방식이 광고 단위다. 이 PR은 로더(`adsbygoogle.js`)만 넣는다. 광고 단위 태그는 넣지 않는다. 구 템플릿에서 확인된 slot ID는 없다. [AdSense 자동 광고 안내](https://support.google.com/adsense/answer/9261307/)

## 1. 무엇이 바뀌었나 (파일 지도)

- [`web/lib/google-integrations.ts` L12–L20](https://github.com/kirkim/kirkim.github.io/blob/b37231659fcc5081e43ace7002354fb60386b79e/web/lib/google-integrations.ts#L12-L20) — 구 Jekyll 값을 옮긴 객체. 값의 출처 주석이 함께 있다.
- [`web/lib/google-integrations.ts` L31–L65](https://github.com/kirkim/kirkim.github.io/blob/b37231659fcc5081e43ace7002354fb60386b79e/web/lib/google-integrations.ts#L31-L65) — 브라우저에서 실행될 인라인 스크립트를 문자열로 만든다.
- [`web/app/_components/GoogleIntegrations.tsx`](https://github.com/kirkim/kirkim.github.io/blob/b37231659fcc5081e43ace7002354fb60386b79e/web/app/_components/GoogleIntegrations.tsx) — 그 문자열을 `<Script>`로 감싸 루트 레이아웃에 한 번 넣는다.
- [`web/app/layout.tsx`](https://github.com/kirkim/kirkim.github.io/blob/b37231659fcc5081e43ace7002354fb60386b79e/web/app/layout.tsx) — `metadata.verification`에 소유권 값을 넣고, 본문 끝에 로더를 붙인다.
- `web/public/ads.txt`, `web/public/sellers.json`, 소유권 확인 HTML 파일 — 구 사이트 파일을 그대로 복사했다. 경로가 루트이므로 빌드 후 `out/`의 루트에 같은 이름으로 나온다.
- [`web/lib/google-integrations.test.ts`](https://github.com/kirkim/kirkim.github.io/blob/b37231659fcc5081e43ace7002354fb60386b79e/web/lib/google-integrations.test.ts) — 가짜 `location`과 `document`로 스크립트를 실행해 결과를 검사한다.

## 2. 핵심 코드 읽기

### 2.1 운영 주소인지는 빌드가 아니라 브라우저에서 판단한다

같은 정적 산출물을 운영 사이트와 미리보기에 사용할 수 있도록 스크립트에서 현재 주소를 확인한다.

```js
if (location.origin !== config.origin) return;
```

`config.origin`은 `siteConfig.url`에서 나온 운영 origin이다. 로컬 주소나 미리보기 주소에서는 여기서 바로 끝나므로 외부 요청이 나가지 않는다. 테스트는 `kirkim.github.io.evil.test` 같은 비슷한 주소에서도 로더가 붙지 않는지 확인한다.

### 2.2 중복 방지는 전역 플래그 하나로 한다

```js
if (window.__kirkimGoogleLoaded) return;
window.__kirkimGoogleLoaded = true;
```

문서 안에서 같은 스크립트가 두 번 실행되더라도 두 번째 실행은 로더와 `config`를 다시 보내지 않는다. 테스트는 같은 코드를 두 번 실행해도 `script` 두 개와 `config` 한 번만 남는지 확인한다.

### 2.3 `gtag`는 설정 한 번, 나머지는 GA4에 맡긴다

```js
window.gtag("config", config.measurementId);
```

`config`는 측정 ID를 한 번 등록하면서 첫 화면의 `page_view`를 보낸다. 향상된 측정에서 브라우저 기록 이벤트 옵션이 활성화돼 있으면 이후 내부 이동도 집계한다. 그래서 자체 `page_view` 코드가 없다. 테스트는 생성된 코드에 `page_view`, `analytics.js`, `UA-` 문자열이 없는지도 확인한다. 구 Universal Analytics 코드가 섞이지 않게 막는 장치다.

### 2.4 AdSense 로더에만 `crossorigin`을 준다

```js
loadScript(config.adsenseSrc, "anonymous");
```

공식 AdSense 코드도 로더에 `crossorigin="anonymous"`를 붙인다. GA 로더에는 붙이지 않았다. 테스트에서 두 번째 script만 `crossOrigin` 값을 가지는지 확인한다.

## 3. 직접 확인하기

PR에서 보고된 검증 결과다. 재현하려면 저장소에서 아래 순서로 실행한다.

- `web/`에서 `npm test`: 59개 테스트 통과
- ESLint, TypeScript 검사, 정적 빌드 통과. [GitHub Actions 빌드](https://github.com/kirkim/kirkim.github.io/actions/runs/51898993157)
- `out/` 루트에 `ads.txt`, `sellers.json`, 소유권 확인 HTML이 원본과 바이트 단위로 같은지 비교
- `out/`의 대표 HTML 3개에 `google-site-verification` meta가 들어 있는지 확인
- 브라우저 네트워크 탭에서 `localhost` 주소로 열었을 때 Google 로더 요청이 0개인지 확인
- 운영 origin을 흉내 낸 페이지에서 GA4 로더와 AdSense 로더가 각각 1개인지, `config`가 1회인지, 내부 이동 뒤에도 같은지 확인

**배포 후 확인** — 실제 GA4 속성과 AdSense 계정의 설정(Auto ads 켜짐 여부, 데이터 수신, 소유권 "확인됨" 상태)은 이 환경에서 볼 수 없다. 코드는 값을 보존했을 뿐이고, 운영 확인은 Google 콘솔에서 따로 해야 한다.

## 4. 리뷰할 때 확인할 지점

- 운영 배포 뒤 Search Console에서 소유권이 여전히 "확인됨"인지 본다. 값이 한 글자라도 다르면 실패한다.
- `ads.txt`가 `https://kirkim.github.io/ads.txt`에서 200으로 열리는지 본다. 경로가 바뀌면 AdSense가 인식하지 못한다.
- 운영에서 페이지를 여러 번 이동한 뒤 GA4 실시간 보고서에서 페이지 조회가 이동마다 쌓이는지 본다. 향상된 측정 설정이 꺼져 있다면 내부 이동이 빠진다.
- AdSense 콘솔의 사이트 상태가 Auto ads 기준인지 확인한다. 이 PR은 광고 단위를 넣지 않으므로, 수동 광고 단위만 쓰던 계정이라면 광고가 나가지 않을 수 있다.

## 5. 남은 문제와 다음 작업

- 실제 운영 속성 확인(위 3번의 마지막 항목)은 배포 뒤 사용자가 콘솔에서 직접 본다.
- 댓글 연동은 Next.js 사이트에 아직 없다. 구 Jekyll 템플릿의 댓글 설정은 이번 범위가 아니다.
- 구 Jekyll 사이트의 분석 스크립트를 걷어내는 시점은 Jekyll 제거 단계에서 다룬다.
