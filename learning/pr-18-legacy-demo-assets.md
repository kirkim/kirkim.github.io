# PR #18 — 옛 글의 인터랙티브 예제 파일 복원

- PR: https://github.com/kirkim/kirkim.github.io/pull/18 · 커밋: [8d6cc3c](https://github.com/kirkim/kirkim.github.io/commit/8d6cc3c93e2266724cee89aab3ef4fe923041b09)
- 한 줄 요약: Jekyll 시절 글에 들어 있던 iframe 데모가 Next.js 전환 후 404가 나던 것을, 원본 파일을 옮기지 않고 심링크로 되살렸다.

## 0. 먼저 알아둘 개념

- **정적 export**: `next.config.ts`의 `output: "export"` 때문에 빌드 결과는 서버 없이 열리는 HTML·JS·CSS 파일 묶음(`web/out/`)이다. 서버가 실행해 주는 기능은 없다.
- **`public/` 폴더**: 그 안의 파일은 빌드 때 그대로 복사되어 `/경로`로 바로 열린다. 그래서 `web/public/assets/js_study/...`는 공개 URL `/assets/js_study/...`가 된다.
- **심링크(symbolic link)**: Git은 링크 자체를 "다른 경로를 가리키는 한 줄짜리 텍스트"로 저장한다. 체크아웃하면 파일 시스템에 링크가 만들어진다.
- **iframe**: 글 안에 다른 HTML 페이지를 작은 창으로 끼워 넣는 태그다. 끼워진 페이지는 자기 파일 위치 기준으로 `app.js`, `style.css` 같은 상대 경로를 해석한다.
- **eslint `globalIgnores`**: 린트 검사에서 특정 경로를 제외하는 설정이다. 제외된 파일은 규칙 위반 여부를 검사하지 않는다.

## 1. 무엇이 바뀌었나 (파일 지도)

- 커밋 1개, 26개 파일, 추가 27줄. 심링크 25개 + `web/eslint.config.mjs` 2줄.
- 심링크 25개는 `web/public/assets/js_study/` 아래에 있고, 가리키는 곳은 저장소 루트의 `assets/js_study/`(Jekyll 원본)다. 원본 파일은 그대로 두었다.
- 루트 `assets/js_study/`에는 실파일 46개가 있다. 이 중 25개만 링크되고, 나머지 21개는 Next.js 산출물에 들어가지 않는다.
- 빌드 결과(`web/out/assets/js_study/`)에는 실파일 25개가 들어 있고 심링크는 0개다. 내보내기 과정에서 링크가 실제 파일로 풀린다.

## 2. 핵심 코드 읽기

- 글에서 쓰는 주소: `web/content/posts/javascript/study/` 아래 5개 글(`temp`, `add_todo_button`, `paint_brush`, `todo_list`, `promise`)에 iframe이 8곳 있다. 예제는 7종이고, `todolist`는 두 글에서 쓴다.
- 상대 경로 의존: 각 데모 HTML은 같은 폴더의 파일을 상대 경로로 부른다. 예를 들어 `mouseEvent.html`은 `style.css`와 `app.js`를, `todoBtn.html`은 `css/todo.css`와 `src/main.js`를 부르고, `main.js`는 `./todoBtn.js`를 import한다.
- 그래서 폴더 구조를 평평하게 옮기면 깨진다. 심링크는 원본과 같은 폴더 구조를 유지하므로 상대 경로가 그대로 맞는다.
- 설정 주석(`web/eslint.config.mjs`)은 이 폴더를 "옛 글 iframe 데모이며, 루트 Jekyll 원본을 가리키는 심링크라 수정하지 않고 보존한다"고 적는다.

## 3. 직접 확인하기

- 빌드 후 `web/out/assets/js_study/` 아래 파일 수와 심링크 수를 센다(`find ... -type l`이 0이어야 함).
- 옛 글 URL을 열어 iframe 안의 스타일과 스크립트가 동작하는지 본다. 예: `/posts/javascript/study/todo_list/`.
- `web/out/assets/js_study/todolist/`에 `app2.js`, `style.css`, `todolist.html` 세 파일만 있는지 확인한다.

## 4. 리뷰할 때 의심할 지점

- 이 경로에 기존 데모를 보존하는 동안 앱 코드 규칙의 적용 범위에서 제외한다. 예제를 앱 코드로 이관한다면 검사 범위도 다시 확인한다.
- 이 폴더는 공개 정적 파일로 그대로 배포된다. 그래서 공개 범위를 "글에서 실제로 쓰는 25개"로 좁혔다. 새 예제를 추가할 때도 불필요한 폴더(작업용 파일, 문서, 실험본)를 함께 링크하지 않는다.
- 심링크는 일부 체크아웃 설정(예: Windows, 심링크를 지원하지 않는 복사 도구)에서 일반 파일로 풀리지 않거나 깨질 수 있다. 배포 환경에서 빌드 결과를 다시 확인한다.

## 5. 남은 문제와 다음 작업

- 원본 `assets/js_study/`를 옮기지 않았으므로, Jekyll 원본을 나중에 지우면 이 심링크가 모두 깨진다. 원본을 정리할 때는 링크를 실제 파일로 대체하거나 참조 경로를 함께 옮긴다.
- 사용하지 않는 21개 파일(`nomad_final` 등)은 그대로 남아 있다. 필요하면 별도 PR에서 정리한다.
- 헤드리스 Chrome에서 iframe 8곳을 열어 문서와 종속 파일에 4xx 응답이나 JavaScript 예외가 없음을 확인했다. [GitHub Actions 빌드](https://github.com/kirkim/kirkim.github.io/actions/runs/51899757799)
