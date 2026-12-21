# 운영 전환 추적 PR — 왜 새 PR이 필요한가

- PR: [#8](https://github.com/kirkim/kirkim.github.io/pull/8) (draft) · base `master` ← head `feat/next-migration` · **운영 전환 승인 전까지 draft**
- 배포 확인: `master`를 `b1c6392`로 복구한 뒤 GitHub Pages legacy build/deploy 성공([run 50793042816](https://github.com/kirkim/kirkim.github.io/actions/runs/50793042816)), Pages 상태 `built`(`b1c6392`)
- 기준 커밋: [`bca7418`](https://github.com/kirkim/kirkim.github.io/commit/bca7418fcb366e10e63a822e6c826159589e3311) · [`b1c6392`](https://github.com/kirkim/kirkim.github.io/commit/b1c639275ea2df03f895d9fcedf5abfc330765a2) · [`0edee39`](https://github.com/kirkim/kirkim.github.io/commit/0edee39cc66da0f05e525f37c648974993263037)
- 한 줄 요약: 기능 PR 하나하나의 병합과 **운영 전환을 위한 master 병합** 을 분리해서, 운영 전환은 별도 PR에서만 추적한다.

PR #1~#7의 내용은 각 학습 문서(`pr-01`~`pr-07`)에 있으므로 여기서는 반복하지 않는다. 이 문서는 **병합 경계와 이력**만 다룬다.

## 1. 무슨 일이 있었나

- 원래 계획은 `master`(라이브 Jekyll)에 **모든 마이그레이션이 끝난 뒤에만** 병합하는 것이었다.
- 그러나 [`bca7418`](https://github.com/kirkim/kirkim.github.io/commit/bca7418fcb366e10e63a822e6c826159589e3311)에서 PR #1이 `master`에 먼저 병합됐다. 기능 PR들의 승인이 운영 전환 승인으로 잘못 이어진 것이 원인이다.
- 이를 바로잡기 위해 [`b1c6392`](https://github.com/kirkim/kirkim.github.io/commit/b1c639275ea2df03f895d9fcedf5abfc330765a2)에서 `master`를 **revert**했다. 기록은 남고, 내용은 병합 이전의 Jekyll 원본으로 돌아간다.
- 통합 브랜치 `feat/next-migration`은 유지했다. [`0edee39`](https://github.com/kirkim/kirkim.github.io/commit/0edee39cc66da0f05e525f37c648974993263037)에서 마이그레이션 변경을 다시 적용해 통합 결과를 맞췄다.
- PR #1은 이미 병합된 이력이 남아 있다. 새 PR #8은 복구된 `master`를 base로 현재 Next.js 변경 전체를 다시 검토하고 추후 머지할 수 있게 한다.

### 확인된 tree

| 브랜치·커밋 | 확인 대상 | tree |
|---|---|---|
| `master` `b1c6392` | 병합 이전 원본 `d5ef85a` | `263087c…` 동일 |
| `feat/next-migration` `0edee39` | 통합 결과 `5e72b78` | `98ce9e8…` 동일 |

tree 해시를 비교해 두 브랜치의 파일 내용이 목표 상태와 정확히 같은 것을 확인했다.

<details>
<summary>검증 명령</summary>

```bash
git rev-parse b1c639275ea2df03f895d9fcedf5abfc330765a2^{tree} d5ef85a^{tree}
git rev-parse 0edee39cc66da0f05e525f37c648974993263037^{tree} 5e72b78^{tree}
```

</details>

## 2. 이력 보존과 릴리스 경계

운영 전환을 위해 세 가지 경계를 지킨다.

1. **`master`는 라이브 기준선이다.** 운영 전환 PR이 승인된 뒤에만 여기에 병합한다. 다른 기능 PR은 `master`를 base로 하지 않는다.
2. **`feat/next-migration`은 통합 브랜치다.** 작은 기능 PR은 모두 이 브랜치를 base로 올리고, 여기에 병합한다.
3. **운영 전환 PR은 별도 승인으로만 병합한다.** 기능 PR 승인과 CI 통과는 통합 작업이 완료됐다는 근거다. 실제 릴리스 시점은 별도로 판단한다.

이력은 지우지 않는다. 이미 공개된 `bca7418`도 기록에 그대로 있다. 되돌릴 때는 새 커밋(`revert`)으로만 처리한다.

## 3. 완료와 운영 전환 승인 조건

운영 전환 PR을 병합 후보로 올리려면 다음이 모두 충족돼야 한다.

- [ ] 마이그레이션 기능 PR이 모두 통합 브랜치에 병합됐고, 남은 필수 작업이 없다.
- [ ] 로컬 검증(lint, TypeScript, 테스트, build)이 통과했고, 정적 export에서 글 165편과 리다이렉트 165개가 확인됐다.
- [ ] 배포 전환 절차와 롤백 방법을 [배포 문서](https://github.com/kirkim/kirkim.github.io/blob/0edee39cc66da0f05e525f37c648974993263037/web/doc/DEPLOY.md)에서 검토했다.
- [ ] **사용자가 운영 전환을 명시적으로 승인했다.** 이 승인은 PR 리뷰나 기능 PR 승인과 별도로 받는다.

승인 후 PR #8을 머지하고 배포 문서에 따라 Pages 소스를 Actions로 변경한다. 실제 Next.js 배포는 지정된 변수와 워크플로로 수행한다.

### 남은 작업

- 배포 후 NFC/NFD 이미지 파일명 1건(로컬 536, Linux 537)의 404 여부 확인
- 옛 내부 주소 12개(본문 링크 42건)의 별칭 복원 여부 결정
- 댓글 시스템과 광고·애널리틱스 파일 유지 여부 결정
- 배포 전환 시점에 Jekyll 파일 제거 준비(`assets/img` 실제 이동, `_posts`와 Jekyll 설정 삭제)
- 디자인 및 구조 리디자인, 검색·PWA 등 마이그레이션의 남은 기능

## 4. 리뷰할 때 의심할 지점

1. **운영 전환 PR의 base가 `master`인지, draft인지** 먼저 확인한다. 다른 기능 PR의 base는 `feat/next-migration`이어야 한다.
2. **운영 전환 승인 전 `master`의 Jekyll 기준선**을 확인한다. 조기 병합 복구 시점에는 `web/` 디렉터리 없이 기존 Jekyll 코드와 동일하다.
3. **통합 브랜치의 마이그레이션 변경이 보존됐는지** 확인한다. 새 PR은 기존 승인 기능과 이후 개발할 기능을 운영 전환 시점까지 포함한다.

## 5. 다음 작업

- 기능 PR의 다음 작업은 통합 브랜치 base로 진행하고, 학습 문서는 `docs/learning`에 같은 방식으로 쌓는다.
