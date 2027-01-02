# Jekyll 제거와 Pages 배포 전환 이해하기

> 대상: iOS/Unity 네이티브 경험자. 정적 배포·GitHub Pages·Actions는 처음 다룬다.
> 범위: `chore/remove-jekyll`, 통합 브랜치 `feat/next-migration` 대상. 이 브랜치에는 #31 커밋이 이미 포함돼 있고, 이 PR은 리뷰 전까지 draft로 둔다.

## 한 줄 요약

블로그의 빌드 원본이 루트의 Jekyll 파일에서 `web/` Next 앱(산출물 `web/out/`)으로 옮겨갔다. 옛 소스는 Git 롤백 ref에 보존하고 루트에서는 지운다.

## 1. 현재 라이브

- Pages 빌드 방식은 GitHub Actions(`build_type: workflow`)다.
- `deploy` 잡의 조건은 워크플로 `if`로만 건다: `master` && 변수 `ENABLE_PAGES_DEPLOY == 'true'`. 환경 보호 규칙은 없다.
- 롤백 ref `rollback/jekyll`은 커밋 `b1c6392`이며, 루트에 Jekyll 소스가 있다.

## 2. 워크플로

- `build`(항상): 빌드 → 검증 → Pages artifact 업로드.
- `deploy`(조건부): artifact를 Pages에 게시.

iOS로 치면 `build`는 Archive와 검증, `deploy`는 App Store Connect 업로드다. 스위치는 코드가 아니라 저장소 변수에 둔다.

## 3. 루트 vs 산출물

- legacy: Pages가 저장소 루트를 받아 Jekyll로 직접 빌드했다.
- 현재: 워크플로가 `web/out/`을 만들어 그것만 게시한다.

Unity로 치면 프로젝트 폴더를 빌드 머신에 맡기던 방식에서, 빌드된 플레이어 폴더만 배포하는 방식으로 바뀐 것이다.

## 4. 롤백 ref 보존

- 태그가 아니라 브랜치다. Pages Source의 Branch 드롭다운에서 고를 수 있어야 하기 때문이다.
- 삭제하지 않는다. 롤백은 옛 소스 트리를 그대로 게시하는 일이다.
- `ENABLE_PAGES_DEPLOY=false`는 앞으로의 배포만 막는다. 이미 게시된 사이트는 남는다. 옛 사이트로 돌리려면 Source를 `rollback/jekyll` `/`로 바꿔야 한다.
- 순서: 변수를 `false`로 → 진행 중인 deployment가 없는지 확인(변수는 실행 중인 run을 멈추지 않는다) → Source 변경. 운영 승인 후에만 한다.

## 5. 보존 범위

- **URL**: 구 글 주소는 `postbuild`(`gen-redirects.ts`)가 `out/`의 같은 경로에 stub HTML(meta refresh + canonical)로 만든다. 정적 export는 서버 redirect가 없어서 파일로 만든다. 대상이 없거나 경로가 겹치면 빌드가 실패한다.
- **검증된 수**: 글 165, sitemap 193, RSS 30, redirect 216.
- **자산**: 운영 원본은 `web/public/assets/`다. 옛 데모 자산 중 현재 배포되지 않는 것은 산출물에 없다. 루트 `assets/`는 제거되므로, 이런 파일을 되살릴 수 있는 곳은 롤백 ref뿐이다.
- **태그 주소**: 구 `/tag/<이름>/`은 새 카테고리 목록과 짝이 맞는 것만 stub가 된다. 예전에는 짝이 없는 주소를 조용히 건너뛰어서, 새 목록이 사라져도 검사가 통과했다. 그래서 구 태그 주소 목록을 코드에 동결해 두고, 주소마다 stub가 반드시 생성되도록 바꾸는 것이 #32의 방향이다.
- **메타데이터**: 사이트 주소 `https://kirkim.github.io`는 `_config.yml`의 `url`과 `site-config.ts`에서 같은 값이다. 구 URL 날짜는 front matter의 UTC 날짜 기준이라 파일명(KST)과 하루 차이가 날 수 있다.

## 6. #31과 머지 순서

- #31은 링크 26개를 실파일 562개(`img` 537 + `js_study` 25)로 바꾼다. Git blob과 mode는 그대로다.
- 이 PR(#32)은 #31 커밋을 포함하고 base는 `feat/next-migration`이다. #31은 아직 병합 대기 중이므로, 이 PR은 검토가 끝나도 #31 병합 전까지 draft로 둔다.
- NFC/NFD 파일명은 두 경로를 모두 Git에 둔다. macOS 로컬 체크아웃에서는 한 파일로 합쳐져 536개로 보인다. Git과 Linux CI는 537개다. 검증 기준은 Git과 CI다.

## 7. 검증 기준

- CI `build` 잡: `public/assets` 심볼릭 링크 없음, `out/` 링크 없음, `out/assets/img` 비어 있지 않음, 글 페이지 존재.
- 계약 검사: sitemap 193 URL 실파일 존재, RSS 30 item 링크 실파일 존재, `robots.txt`의 `Sitemap:` 줄.
- redirect 216 stub가 `out/`에 생성되고 대상 파일이 있음.
- 태그 주소는 동결 목록 전체가 stub로 생성되어야 한다. 건너뛰기를 허용하지 않는다.
- NFC/NFD 두 경로가 Git 트리와 CI 산출물에 모두 존재함.
- 운영 응답 확인(홈, 글, 구 URL stub, `/sitemap.xml`, `/feed.xml`)은 운영 승인 후 설정을 바꾼 뒤에 한다.
