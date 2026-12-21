# PR #7 — 글 상세 목차 추가

- PR: https://github.com/kirkim/kirkim.github.io/pull/7 · base `feat/next-migration` ← head `feat/post-toc`
- 커밋: [`ae1ef79`](https://github.com/kirkim/kirkim.github.io/commit/ae1ef791d69c4407af5480d73e76cc56f690b0ff) `[feat] 글 상세에 정적 목차를 추가`
- 한 줄 요약: 글 제목 아래에 본문 h2~h6으로 목차를 만들고, 누르면 그 제목으로 이동한다.

## 1. 이 PR이 필요한 이유

긴 글에서 원하는 절을 찾으려면 스크롤을 여러 번 해야 한다. 목차가 있으면 절 단위로 바로 이동할 수 있다. 목차 링크는 본문 제목과 **같은 `id`**를 가리켜야 한다. 어긋나면 링크를 눌러도 아무 데도 가지 않으므로, 이 일치가 이 PR의 핵심 조건이다.

## 2. 구조 결정

**데이터 흐름 (PR #3과 결합한 정적 빌드 시점)**

```
Markdown → HTML 트리 → 제목 id 부여 → 목차 수집 + 본문 HTML 생성
                                      ↓
                   글 페이지: 목차(해시 링크) + 본문 HTML
```

- **데이터 가공**은 `lib/markdown.ts`가 맡는다. 본문 HTML과 목차를 함께 돌려준다. [렌더링 코드](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/lib/markdown.ts#L71-L96)
- **표시**는 `post-toc.tsx`가 맡는다. 서버 컴포넌트이고 `"use client"`가 없다. 해시 링크만 쓰므로 목차에 클라이언트 JavaScript가 필요 없다.
- **기존 호출 호환**: `renderMarkdown`은 그대로 HTML만 돌려준다. 목차가 필요한 글 상세에서만 `renderMarkdownWithToc`를 쓴다.
- 호출별 목차 배열을 생성해 글 사이에 값이 섞이지 않도록 했다.

**관례 평가.** Next/React 관례에 맞는다. 데이터 가공과 표시를 나눴고, 정적 export에서는 목차가 빌드 때 완성된다. 클릭 시에는 브라우저의 기본 해시 이동을 사용한다.

**중첩 만들기.** 제목은 본문 순서대로 들어오고, 각 항목은 앞에서 가장 가까운 더 얕은 제목의 자식이 된다 ([`buildTree`](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/app/posts/%5B...slug%5D/post-toc.tsx#L12-L24)). 단계가 건너뛰어도(h2 다음 바로 h4) 깨지지 않는다.

## 3. 버린 선택지

- **브라우저에서 DOM 훑기** (평가 대안, 이 PR 기록에는 검토 흔적 없음): `"use client"` + `useEffect` + `querySelectorAll`로 제목을 다시 찾는 방식. 빌드 때 알 수 있는 정보를 브라우저에서 다시 찾고, 클라이언트 코드가 늘어난다. 또한 [`4d03d39`](https://github.com/kirkim/kirkim.github.io/commit/4d03d39241b5e4d8356a2e2f63b44b27a4fbd360)의 [`project/no-use-effect` 규칙](https://github.com/kirkim/kirkim.github.io/blob/4d03d39241b5e4d8356a2e2f63b44b27a4fbd360/web/eslint-rules/no-use-effect.mjs)이 기본적으로 막으므로, 이 방식을 쓰려면 예외 사유를 따로 달아야 한다.
- **목차 전용 slug 함수** (평가 대안, 기록에 검토 흔적 없음): 목차만을 위한 `id` 규칙을 따로 만드는 방식. 본문 `id` 규칙과 한 글자라도 다르면 링크가 빈 곳을 가리킨다. 현재 코드는 본문 파이프라인의 `id`를 그대로 읽으므로 이 어긋남이 구조상 생기지 않는다.

## 4. 처음 나온 문법과 API

<details>
<summary>펼쳐서 보기: 처음 나온 API</summary>

- **`aria-label="목차"`**: 목차 영역에 이름을 붙여 스크린 리더 사용자가 "목차 영역"으로 찾을 수 있게 한다.

</details>

## 5. 리뷰할 때 의심할 지점

1. **플러그인 순서** — [`markdown.ts` L77–L78](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/lib/markdown.ts#L77-L78): `rehypeCollectToc`는 `rehypeSlug` 뒤에 있어야 한다. 앞으로 옮기면 자동 생성되는 `id`를 읽지 못해 Markdown 제목이 목차에서 누락된다. 플러그인 순서 일반론은 [PR #6 학습 문서 0-6절](pr-06-post-code-copy.md#0-6-rehype-플러그인-순서)을 본다.
2. **같은 `id`를 가진 요소** — [`markdown.ts` L46–L50](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/lib/markdown.ts#L46-L50): 앞선 요소가 같은 `id`를 가지면 뒤의 제목은 목차에서 빠진다. 브라우저도 첫 요소로 이동하므로 링크와는 일치한다. 같은 제목이 반복되는 흔한 경우는 rehype-slug가 접미사를 붙이므로, 실제로 문제가 되는 것은 원문 HTML에 직접 쓴 `id`가 겹치는 경우다.
3. **목차가 없는 옛 글** — h2~h6이 없는 글 4개에 목차가 숨겨지는 것은 현재 정책대로 동작한 결과다. 이 중 h1만 있는 두 글은 아래 7절에서 판단한다. [목차 표시 조건](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/app/posts/%5B...slug%5D/post-toc.tsx#L55-L56)

## 6. 규칙 후보

- **에이전트 지시 후보** — 동일한 원본 데이터에서 만들어지는 화면과 탐색 정보는 공통 변환 결과를 재사용한다. 빌드 시 알 수 있는 정보는 기존 `useEffect` 제한 원칙에 따라 처리한다.
- **테스트 후보**: `renderMarkdownWithToc`의 결과에서 각 목차 항목의 `id`가 본문에서 첫 번째로 같은 `id`를 가진 `h2`~`h6`이고 글자가 같은지 확인한다. 제목 없는 입력이면 목차가 빈 배열인지도 확인한다.

## 7. 내가 결정할 것

**승인할 구조 결정** — 현재의 정적 목차 방식을 추천한다. 본문과 목차가 같은 변환 결과를 사용하고 추가 클라이언트 코드가 없다. 이후 현재 읽는 위치를 자동으로 강조하는 기능이 필요해지면 그때 브라우저 동작을 별도로 추가할 수 있다.

**사용자 경험에 관한 선택** — 아래는 구조를 승인한 뒤 바꿀 수 있는 정책이다.

1. **목차 깊이 (h2~h6 vs h2·h3)** — 추천: 현재처럼 h2~h6. 깊이를 줄이면 목차는 짧아지지만 h4 이하 절로는 바로 갈 수 없다. 글이 대부분 h2·h3 구조라면 차이가 작다.
2. **`<h1>` 제목을 목차에 넣을지** — 원문에 `<h1>`로 쓴 절 제목이 있는 글 2개(`42seoul/pipex/2021-08-05-start_pipex`, `ios/swift/2022-08-09-error_handling`)는 현재 목차가 없다. 페이지의 대표 제목은 이미 h1이므로 현재 정책(h1 제외)을 유지하고, 목차가 필요한 옛 글의 본문 절 제목은 추후 h2로 조정하는 것을 추천한다. 본문 h1을 허용하면 해당 두 글에도 목차를 제공할 수 있다.
3. **목차 접기** — 추천: 당장은 펼친 상태로 둔다. 접으면 긴 목차가 첫 화면을 덜 가리지만 한눈에 보기 어렵다. 접기를 선택하더라도 HTML의 기본 `<details>` 요소로 구현하면 별도 JavaScript가 필요 없다.

## 검증

- **이번 렌더링 검증 (Codex 실행, 이 PR 브랜치 `ae1ef79`의 `renderMarkdownWithToc`를 기존 글 원문 165개에 직접 실행)**: 165개 글 중 161개에 목차가 생기고 링크는 1,638개다. 목차가 없는 4개는 본문에 h2~h6 제목이 하나도 없는 글이다. 브라우저와 정적 빌드는 다시 실행하지 않았다.
- **이전 검증 (작업자 기록)**: lint, TS 타입 검사, build 통과. 정적 export 결합에서 링크 1,638개가 모두 본문 제목을 가리켰고, JavaScript를 끈 Chrome에서 목차 이동을 확인했다.

<details>
<summary>재현 명령과 근거 (접어 둠)</summary>

이 PR 단독 브랜치에는 정적 export 설정이 없다. 아래는 PR #3 설정과 PR #6을 함께 적용한 임시 결합 브랜치에서 실행한다. `npm ci --legacy-peer-deps`는 PR #3 워크플로의 설치 명령과 같다 ([`2efece8`의 `next-pages.yml` L35](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/.github/workflows/next-pages.yml#L35)).

```bash
cd web
npm ci --legacy-peer-deps
npm run lint
npx tsc --noEmit
npm run build            # next.config.ts에 output: "export"가 있어야 web/out 생성
```

- `web/out`의 글 HTML에서 목차 링크 `href="#…"`의 해시를 디코딩한 값이 본문 제목 `id="…"`와 같은지 본다.
- 이번 렌더링 검증에서는 구현 SHA `ae1ef79`의 Markdown 모듈을 기존 설치 의존성으로 실행해 전체 글의 HTML과 목차를 확인했다. 목차가 없는 글은 `ios/swift/error_handling`, `etc/tips/prettier_tip1`, `42seoul/pipex/start_pipex`, `etc/tips/red_line`이다.

</details>
