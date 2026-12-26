# PR #24 — 글 상세에 이전·다음 읽기 링크 추가
- PR: https://github.com/kirkim/kirkim.github.io/pull/24 · 커밋: [`e301294`](https://github.com/kirkim/kirkim.github.io/commit/e301294)
- 한 줄 요약: 글 하단에 "더 오래된 글 / 더 최근 글" 링크 두 개를 붙여, 목록으로 돌아가지 않고 시간 순서대로 계속 읽을 수 있게 했다. 글 파일과 날짜는 바꾸지 않았다.

## 0. 먼저 알아둘 개념
- **순수 함수** — 파일을 읽지 않고 입력 배열만 보고 결과를 내는 함수다. `getPostNeighbors`는 이 방식이라 테스트에 파일 시스템이 필요 없다.
- **`findIndex`와 배열 인덱스** — 배열에서 조건에 맞는 첫 위치를 찾는다(`-1`이면 없음). 이 PR은 최신순 배열에서 `i+1`이 더 오래된 글, `i-1`이 더 최근 글이라는 규칙을 쓴다.
- **세그먼트별 `encodeURIComponent`** — URL을 `/`로 나눈 뒤 각 조각만 인코딩한다. 공백, `#`, 한글이 들어간 slug도 주소가 깨지지 않게 한다.
- **Tailwind 반응형 접두사** — `sm:grid-cols-2`는 작은 화면에서 한 열, `sm` 이상에서 두 열이라는 뜻이다.

## 1. 무엇이 바뀌었나 (파일 지도)
- [`web/lib/post-neighbors.ts`](https://github.com/kirkim/kirkim.github.io/blob/e301294/web/lib/post-neighbors.ts) — 이웃 글 계산 순수 함수(44줄)
- [`web/app/posts/[...slug]/post-neighbor-nav.tsx`](https://github.com/kirkim/kirkim.github.io/blob/e301294/web/app/posts/%5B...slug%5D/post-neighbor-nav.tsx) — 링크 두 개를 그리는 nav 컴포넌트
- [`page.tsx` L9–L10, L42–L43, L93](https://github.com/kirkim/kirkim.github.io/blob/e301294/web/app/posts/%5B...slug%5D/page.tsx) — import, 이웃 계산 호출, 본문 아래 배치
- [`post-neighbors.test.ts`](https://github.com/kirkim/kirkim.github.io/blob/e301294/web/lib/post-neighbors.test.ts) — 테스트 4개(37줄)

## 2. 핵심 코드 읽기
- **정렬은 바꾸지 않는다.** `getAllPosts()`의 [`posts.ts` L103](https://github.com/kirkim/kirkim.github.io/blob/e301294/web/lib/posts.ts#L103)이 이미 날짜 내림차순으로 정렬한다. 이웃 함수는 그 순서를 그대로 믿는다. 홈 목록, RSS, 검색과 같은 순서가 된다.
- **대상 찾기**: `findIndex`로 현재 글 위치를 찾는다. 없으면 `{ older: null, newer: null }`을 돌려준다([`post-neighbors.ts` L38–L39](https://github.com/kirkim/kirkim.github.io/blob/e301294/web/lib/post-neighbors.ts#L38-L39)).
- **양 끝 처리**: `toNeighbor(arr[i+1])`는 배열 끝을 넘으면 `undefined`를 받아 `null`이 된다. 가장 최근 글은 `i > 0`이 거짓이라 `newer`가 `null`이다([L42](https://github.com/kirkim/kirkim.github.io/blob/e301294/web/lib/post-neighbors.ts#L42)).
- **주소**: `toExportHref`로 만든 경로는 `/posts/c/mid%20%EA%B8%80%231/`처럼 끝에 `/`가 붙는다. 정적 export 설정과 맞추기 위해서다.
- **빈 상태**: 한쪽만 있으면 그 링크만 그리고, 둘 다 없으면 [`post-neighbor-nav.tsx` L16](https://github.com/kirkim/kirkim.github.io/blob/e301294/web/app/posts/%5B...slug%5D/post-neighbor-nav.tsx#L16)에서 `null`을 반환해 빈 `nav` 랜드마크를 만들지 않는다.
- **반응형**: 기본은 세로로 쌓이고([L20](https://github.com/kirkim/kirkim.github.io/blob/e301294/web/app/posts/%5B...slug%5D/post-neighbor-nav.tsx#L20)), `sm:` 이상에서 두 열이 된다. "더 최근 글"은 `sm:col-start-2 sm:text-right`로 오른쪽 칸에 고정된다.

## 3. 직접 확인하기
- 단위 테스트: `cd web && node --test --experimental-strip-types lib/post-neighbors.test.ts` → **4 pass, 0 fail** (이번 작업에서 실행)
- 테스트가 덮는 경우: 가운데 글(양쪽), 최신 글(오래된 쪽만), 가장 오래된 글(최근 쪽만), 글 하나·대상 없음·빈 배열(둘 다 `null`).
- 기존 타임스탬프 확인: 커밋 파일 목록에 `content/` 아래 파일이 없다(`git show --stat e301294`). front matter 날짜는 그대로다.
- 화면 확인은 로컬에서 글 상세를 열어 좁은 폭과 넓은 폭을 비교하는 것이다. 이 문서 작성 중에는 브라우저 확인을 하지 않았다.

## 4. 리뷰할 때 의심할 지점
- **같은 날짜 글의 순서**: 정렬 비교가 `a.date < b.date`라 날짜가 같으면 `0`을 돌려준다. JavaScript 정렬은 안정적이라 파일 순회 순서가 남는다. 같은 날 쓴 글 둘의 "이전/다음"이 파일 순서에 따라 정해진다는 뜻이다.
- **대상 slug 일치**: `findIndex`는 `slugPath` 문자열이 정확히 같아야 한다. 주소 인코딩 전의 원래 slug를 넘기는지 본다(`page.tsx` L43).
- **nav 위치**: `lg:row-start-3`은 목차 그리드 배치에 기대고 있다. 목차 구조가 바뀌면 이 줄도 같이 봐야 한다.

## 5. 남은 문제와 다음 작업
- 같은 날짜 글의 결정적 순서가 필요하면 날짜 뒤에 slug로 보조 정렬하는 방안이 있다. 이번 PR은 정렬을 건드리지 않았다.
- 검토자가 결정할 항목: 결정 필요 항목 없음.
