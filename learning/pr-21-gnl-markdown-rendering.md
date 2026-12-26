# PR #21 — GNL 글 두 편의 Markdown 경계 복원
- PR: https://github.com/kirkim/kirkim.github.io/pull/21 · 커밋: [`c0c675b`](https://github.com/kirkim/kirkim.github.io/commit/c0c675b)
- 한 줄 요약: 옛 블로그 글 두 편에서 목록·C 코드·출력 상자가 글자로 깨져 보이던 것을, 빈 줄 6군데(추가 5, 삭제 1)만 고쳐 원래 모양으로 되돌렸다. 글 내용은 바뀌지 않았다.

## 0. 먼저 알아둘 개념
- **Markdown 안의 생 HTML** — 이 글들은 `<h2>`, `<kkr>` 같은 HTML 태그를 Markdown 사이에 그대로 섞어 썼다. 렌더러는 줄 단위로 "이 블록은 HTML"인지 판정하고, 그 블록 안은 Markdown으로 해석하지 않는다.
- **HTML 블록의 끝 규칙 (CommonMark)** — 줄이 `<h2>`처럼 블록 태그로 시작하면 빈 줄이 나올 때까지가 HTML이다. `<kkr>`처럼 목록에 없는 태그는 그 줄에 여는 태그만 있을 때 시작하고, 역시 빈 줄에서 끝난다. 그래서 `<h2>` 바로 다음 줄의 `* 목록`이나 ```` ```c ````도 Markdown이 아니라 글자로 취급된다.
- **`rehype-raw`** — 생 HTML 문자열을 실제 HTML 요소 트리로 파싱하는 단계다. 여기에 태그가 들어가야 브라우저가 `<kkr>`을 요소로 본다.
- **JS 문법 (테스트 코드)** — `[...s.matchAll(/re/g)]`는 정규식의 모든 일치를 배열로 펼친다. `await import("...")`는 모듈을 비동기로 불러오는 동적 import다.

## 1. 무엇이 바뀌었나 (파일 지도)
- [`gnl_main.md` L15, L21, L65–L66](https://github.com/kirkim/kirkim.github.io/blob/c0c675b/web/content/posts/42seoul/gnl/2021-02-27-gnl_main.md) — heading 뒤 빈 줄, `<h3>` 뒤 빈 줄 추가, 출력 상자 안 빈 줄 삭제
- [`gnl_util_func.md` L15, L19, L47](https://github.com/kirkim/kirkim.github.io/blob/c0c675b/web/content/posts/42seoul/gnl/2021-02-27-gnl_util_func.md) — 세 heading/문단 뒤에 빈 줄 추가 (코드 펜스 앞)
- [`lib/markdown.ts` L84–L98](https://github.com/kirkim/kirkim.github.io/blob/c0c675b/web/lib/markdown.ts) — 렌더 파이프라인. 코드는 바꾸지 않았다.
- [`lib/search-text.ts` L11–L12](https://github.com/kirkim/kirkim.github.io/blob/c0c675b/web/lib/search-text.ts) — 같은 파싱 단계를 쓰는 검색 색인. 이 수정으로 `<unistd.h>` 문구가 색인에 들어온다.
- [`lib/markdown.test.ts` L64–L105](https://github.com/kirkim/kirkim.github.io/blob/c0c675b/web/lib/markdown.test.ts) — 두 글의 렌더·색인 회귀 테스트 2개 추가

## 2. 핵심 코드 읽기
수정 전후의 차이는 한 줄이다. 수정 후 파일에서는 `<h3>` 다음에 빈 줄이 있어 HTML 블록이 끝나고, ```` ```c ````가 코드 펜스로 인식된다.

~~~markdown
<h3 align="middle">&#60; 간단한 main함수 예 &#62;</h3>

```c
~~~

출력 상자는 반대 경우다. `<kkr>`은 줄 전체가 여는 태그라서 빈 줄까지가 한 블록이다. 상자 안에 빈 줄이 있으면 뒤 줄 `0: Hello!`가 문단(`<p>`)이 되어 상자가 둘로 쪼개진다. 그래서 테스트는 상자 2개가 있고 그 안에 `<p>`가 없는지를 본다.

테스트 `gnl_util_func`는 `<code>&#x3C;unistd.h></code>`(인라인 코드)와 C 코드 블록 4개를 확인하고, 색인 텍스트에 `<unistd.h>헤더파일`이 있는지 본다.

## 3. 직접 확인하기
- 단위 테스트: `cd web && node --test --experimental-strip-types "lib/**/*.test.ts"` → **58 pass, 0 fail** (이번 작업에서 실행해 확인)
- 수정 전(`61dcd34`)과 후(`c0c675b`)를 같은 렌더러로 비교한 임시 스크립트 결과 (저장소에는 넣지 않음):
  - `gnl_main`: 목록 0→1, C 코드 블록 0→1, 출력 상자 0→2, 글자 그대로 남은 ```` ``` ````와 `**` 있음→없음
  - `gnl_util_func`: 목록 0→1, 번호 목록 0→1, C 코드 블록 2→4
  - 색인: `<unistd.h>헤더파일` 문구 없음→있음
- 정적 빌드와 GitHub Actions 검사가 통과했다. [CI 실행](https://github.com/kirkim/kirkim.github.io/actions/runs/51900089566)

## 4. 리뷰할 때 의심할 지점
- `git diff 61dcd34 c0c675b -- web/content`가 **빈 줄 추가 5줄, 삭제 1줄**뿐인지 본다. 글자나 태그가 바뀌었다면 문제다.
- 출력 상자 안 빈 줄을 나중에 누가 다시 넣으면 같은 깨짐이 생긴다. 테스트가 이를 막는지 확인한다.
- 테스트 범위는 이 두 글뿐이다. 다른 글에도 `<h2>` 바로 뒤에 목록이나 펜스가 붙은 곳이 있는지는 이 PR에서 조사하지 않았다.

## 5. 남은 문제와 다음 작업
- 다른 옛 글에서 같은 패턴(생 HTML 블록 뒤 빈 줄 누락)을 전수 검사하는 작업은 후속 후보다.
