# 운영 반영 초안: Jekyll 소스 정리가 배포로 이어지는 방식

> 대상: iOS/Unity 네이티브 경험자. GitHub Pages·Actions 배포는 처음 다룬다.
> 상태: `master` 대상 draft. 운영 전환 승인은 확인되지 않았다.

## 한 줄 요약

운영 사이트는 이미 Next.js 정적 산출물을 Actions로 배포한다. 이번 PR은 `master`에 남은 Jekyll 소스와 옛 자산 심볼릭 링크를 정리하며, 새 코드는 넣지 않는다.

## 1. 머지와 배포는 다른 일이다

- `feat/next-migration`에 #32를 머지하는 것은 통합 브랜치 변경이다. 운영에는 영향이 없다.
- `master`에 머지하면 push 이벤트로 워크플로가 돈다. `deploy` 잡은 `master`이고 `ENABLE_PAGES_DEPLOY == 'true'`일 때만 게시한다. `DEPLOY.md` 기록상 이 변수는 `true`이므로, master 머지는 곧 운영 배포다.

Unity로 치면 빌드 결과를 스토어에 올릴지를 코드가 아니라 설정 변수가 정하는 구조다.

## 2. 이번 PR이 master에 바꾸는 것

검증 대상 tree는 `538358b`(#32 머지)의 `081f199`이며, `feat/next-migration`과 같다. 앱 기능 코드는 바꾸지 않는다. 변경은 다음 네 가지다.

- 심볼릭 링크 자산을 실파일로 바꾼 변경 (#31)
- 루트 Jekyll 소스 삭제 (#32)
- 테스트 변경: 리다이렉트 테스트
- 설정·문서 변경: 워크플로의 symlink 검사 단계와 주석, `DEPLOY.md`, `next.config.ts` 주석, eslint 설정 한 곳

## 3. 배포 뒤 확인할 기존 경로

- 운영 대표 주소 25개가 응답하고 없는 주소는 404인지 확인한다.
- 구 Jekyll 주소 stub(`/c/...html`, `/tag/...`, `/page-N/`)이 열리는지 확인한다.
- `/assets/img/...` 공개 URL과 NFC/NFD 이미지 쌍이 200이고 바이트가 같은지 본다.
- `/sitemap.xml`(193 URL), `/feed.xml`(30편), `/robots.txt`를 확인한다.

이 목록은 이전 운영 점검 기준이다. 이번 배포 뒤에 다시 실행해야 한다.

## 4. 롤백: 먼저 revert, 플랫폼 복구는 별도 경로

- **일반 롤백**: 운영 반영 merge commit의 변경을 `master`에서 revert하고, 기존 Actions 배포로 직전 Next 기능을 복구한다. Pages 설정은 바꾸지 않는다.
- **플랫폼 복구(Jekyll)**: `rollback/jekyll`(`b1c6392`)을 Pages Source로 고르는 경로다. 옛 소스는 Pages가 저장소 루트를 직접 빌드하던 방식으로 돌아간다. 이 ref는 삭제하거나 force push로 덮지 않는다.
- **Source 전환 전 확인**: Pages 자동 워크플로가 쓰는 `github-pages` 환경의 배포 브랜치 허용 정책을 먼저 본다. 현재 API 기준 `master`만 허용되어 있어, `rollback/jekyll` 배포가 이 정책에 막히는지 실행 전에 확인해야 한다. 이번 작업에서는 환경 설정을 바꾸지 않는다.
- 플랫폼 복구 순서: 변수 `ENABLE_PAGES_DEPLOY`를 `false`로 바꾸고, 진행 중인 deployment가 없는지 확인한 뒤, 허용 정책을 확인하고 Pages Source를 `rollback/jekyll`의 `/`로 바꾼다.
- `false`만으로는 이미 게시된 사이트가 돌아가지 않는다. 앞으로의 배포만 막는다.
- 출처: [배포 브랜치 정책](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments#deployment-branches-and-tags), [Pages 게시 소스 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 5. 함께 읽을 문서

- #31 자산 실파일화: https://github.com/kirkim/kirkim.github.io/blob/docs/learning/learning/next-public-assets.md
- #32 Jekyll 정리: https://github.com/kirkim/kirkim.github.io/blob/docs/learning/learning/remove-jekyll.md
- 운영 절차 원문: `web/doc/DEPLOY.md`
