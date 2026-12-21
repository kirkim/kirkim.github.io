# PR #7 — 글 상세 목차 추가

- PR: https://github.com/kirkim/kirkim.github.io/pull/7 · base `feat/next-migration` ← head `feat/post-toc`
- 커밋: [`ae1ef79`](https://github.com/kirkim/kirkim.github.io/commit/ae1ef791d69c4407af5480d73e76cc56f690b0ff) `[feat] 글 상세에 정적 목차를 추가`
- 한 줄 요약: 글 제목 아래에 본문 h2~h6으로 만든 목차를 보여주고, 누르면 그 제목으로 이동한다.

## 1. 이 PR이 필요한 이유

긴 글에서 원하는 절을 찾으려면 스크롤을 여러 번 해야 한다. 목차가 있으면 절 단위로 바로 갈 수 있다. 이때 목차 링크는 본문 제목과 **같은 `id`**를 가리켜야 한다. 어긋나면 링크를 눌러도 아무 데도 가지 않는다. 이 불변조건이 이 PR의 핵심이다.

## 2. 구조 결정

목차는 **빌드 때 본문과 같은 파이프라인에서** 모은다. 목차 컴포넌트 자체는 클라이언트 JavaScript가 필요 없다. 해시 링크만 쓰기 때문이다.

**관례 평가.** Next/React 관례에 맞는 편이다. 데이터 가공(마크다운 → HTML과 목차, `lib/markdown.ts`)과 표시(`PostToc`)를 나눴고, 표시는 서버 컴포넌트로 둔다. PR #3과 결합한 정적 export에서는 목차 렌더링이 빌드 때 끝나고, 브라우저는 생성된 HTML의 해시 링크를 따라 이동한다.

| 파일 | 역할 |
|---|---|
| `web/lib/markdown.ts` | `rehypeCollectToc`를 `rehypeSlug` 뒤에 추가. 트리를 읽기만 하고 `{ html, toc }`를 함께 돌려준다 ([L42–L60](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/lib/markdown.ts#L42-L60), [L90–L96](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/lib/markdown.ts#L90-L96)) |
| `web/app/posts/[...slug]/page.tsx` | `<PostToc>`을 제목 아래·본문 위에 둔다 ([L53](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/app/posts/%5B...slug%5D/page.tsx#L53)) |
| `web/app/posts/[...slug]/post-toc.tsx` | 평평한 목록을 중첩 목록으로 바꿔 `nav`로 그리는 컴포넌트. `"use client"`가 없다 |

**중첩 만들기.** 목록은 본문에 등장한 순서대로 들어오고, 각 항목은 앞에서 가장 가까운 더 얕은 제목의 자식이 된다 ([`buildTree` L12–L24](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/app/posts/%5B...slug%5D/post-toc.tsx#L12-L24)). 단계가 건너뛰어도 된다. 예를 들어 `h2` 다음 바로 `h4`가 와도 `h4`는 `h2`의 자식이 된다. 그래서 단계가 빠진 글도 깨지지 않는다.

**구조 선택 하나.** `renderMarkdownWithToc`는 호출할 때마다 새 `toc` 배열을 만들어 `renderHtml`에 넘긴다. HTML만 필요한 기존 `renderMarkdown` 호출에서는 목차 수집 과정이 생략된다. 그래서 글 사이에 값이 섞이지 않는다. 대안은 unified의 `file.data`(vfile)에 담는 방식이다. 이 PR 기록에는 배열 방식을 고른 이유가 없다.

## 3. 버린 선택지

기존 코드와 작업 기록에서 확인할 수 있는 구현 방식의 대안이다.

- **브라우저에서 DOM 훑기** (`"use client"` + `useEffect` + `querySelectorAll`): 클라이언트 코드가 추가되고 빌드 때 알 수 있는 정보를 브라우저에서 다시 찾게 된다.
- **목차 전용 slug 함수**: 본문 `id` 규칙과 한 글자라도 다르면 링크가 빈 곳을 가리킨다. 현재 코드는 본문 파이프라인의 `id`를 직접 읽으므로 이 어긋남이 구조상 생기지 않는다.

## 4. 처음 나온 문법과 API

이전 학습 문서에서 설명한 문법(`?.`, `??`, `key`, `Set`, `encodeURIComponent`, 정규식 `test`, 서버 컴포넌트)은 여기서 다시 설명하지 않는다. 처음 나온 것만 아래에 짧게 적는다.

<details>
<summary>펼쳐서 보기: 처음 나온 API</summary>

- **`aria-label` / `aria-hidden`**: `<nav aria-label="목차">`는 목차 영역에 이름을 붙인다. `aria-hidden="true"`인 "목차" 글자는 스크린 리더가 건너뛴다. 화면에는 보인다.
- **`RegExp.exec`와 캡처 그룹**: `/^h([2-6])$/.exec("h3")`은 `["h3", "3"]`을 돌려준다. `level[1]`이 깊이 숫자다. 이전 문서의 `test`는 맞는지만 보고, 이 PR은 숫자를 꺼내 쓴다.
- **플러그인 팩토리**: `rehypeCollectToc(toc)`는 설정을 받아 플러그인을 돌려주는 함수다. 반환된 플러그인이 실행되면 HAST 트리를 읽는 변환 함수를 돌려준다. 이전 문서의 `.use(플러그인, 옵션)` 설명과 같은 구조를 설정이 있는 경우로 쓴 것이다.

</details>

## 5. 의심할 지점

1. **순서** — [`markdown.ts` L77–L78](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/lib/markdown.ts#L77-L78): `rehypeCollectToc`가 `rehypeSlug` 뒤에 있어야 한다. 앞으로 옮기면 `id`가 없어 목차가 빈다.
2. **중복 `id`** — [`markdown.ts` L46–L50](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/lib/markdown.ts#L46-L50): 앞선 요소가 같은 `id`를 가지면 뒤의 제목은 목차에서 빠진다. 브라우저도 첫 요소로 이동하므로 링크와 일치한다. 같은 제목이 두 번 나오는 실제 글에서 rehype-slug가 접미사를 붙이는지 확인한다.

## 6. 규칙 후보

- **테스트 후보 (목차-본문 `id` 불변조건)**: `renderMarkdownWithToc` 결과의 `html`을 실제 HTML로 파싱한 뒤, (a) 각 `toc[i].id`에 대해 문서에서 그 `id`를 처음 가진 요소가 `h2`~`h6`이고 공백을 정리한 텍스트가 `toc[i].text`와 같은지 확인한다. (b) `toc`의 `id`가 중복되지 않는지 확인한다. (c) 앞선 요소와 `id`가 겹치지 않고 글자가 있는 `h2`~`h6`이 하나 이상인 입력에서 `toc`가 비지 않는지 확인한다. 원문에 `id`가 없는 Markdown 제목을 테스트 입력으로 사용하면 잘못된 플러그인 순서를 (c)로 잡을 수 있다.
- 에이전트 지시나 ESLint 규칙 후보는 없음.

## 7. 내가 결정할 것

1. **목차 깊이**: 지금은 h2~h6 전부다. h2·h3만 보이면 짧아지지만 h4 이하 절로는 바로 갈 수 없다.
2. **목차 접기**: 지금은 항상 펼쳐진 박스다. 접으면 긴 목차가 본문 첫 화면을 덜 가리지만 한눈에 보기 어렵다.
3. **`buildTree` 위치 (선택 사항)**: 지금은 `post-toc.tsx` 안에 있다. 이 함수는 목차 컴포넌트 전용이라 여기 두면 응집도가 유지된다. 순수 함수이므로 현 위치에서도 테스트할 수 있다. `lib/`로 옮기면 테스트 경로가 더 분명해지지만, 파일이 하나 늘고 표시 전용 로직이 흩어진다. 어느 쪽이든 동작은 같다.

## 검증

- 이전 검증(작업자·검수 기록): 이 PR 브랜치에서 lint, TS 타입 검사, build가 통과했다. PR #3 설정과 PR #6 브랜치를 결합한 정적 export에서 165개 글 중 161개에 목차가 나왔고, 링크 1,638개가 모두 본문 제목을 가리켰다. JavaScript를 끈 Chrome에서 목차 링크 이동을 확인했다. 목차가 없던 4개 글의 원인은 기록에 없다.
- 이번 재작성에서는 위 검증을 **다시 실행하지 않았다**. 코드 근거는 커밋 `ae1ef79`의 파일로 확인했다.

<details>
<summary>재현 명령 (접어 둠)</summary>

이 PR 단독 브랜치에는 정적 export 설정(PR #3)이 없으므로, 아래는 **PR #3 설정과 PR #6을 함께 적용한 임시 결합 브랜치**에서 실행한다.

```bash
cd web
npm ci --legacy-peer-deps
npm run lint
npx tsc --noEmit
npm run build            # next.config.ts에 output: "export"가 있어야 web/out 생성
```

- `web/out`의 글 HTML에서 목차 링크 `href="#…"`의 해시를 디코딩한 값이 본문 제목 `id="…"`와 같은지 본다.
- JavaScript를 끈 브라우저에서 목차 링크를 눌러 해당 제목으로 이동하는지 본다.

</details>
