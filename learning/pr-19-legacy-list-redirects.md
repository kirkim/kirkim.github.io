# PR #19 — 구 목록 주소(태그·페이지네이션) 이동 페이지 생성

- PR: https://github.com/kirkim/kirkim.github.io/pull/19 · 커밋: [b6d71f9](https://github.com/kirkim/kirkim.github.io/commit/b6d71f9)
- 한 줄 요약: 옛 Jekyll의 태그 목록 주소(`/tag/<이름>/`)와 홈 번호 주소(`/page-N/`)가 새 사이트에서 404가 되지 않도록, 빌드 때 이동 페이지 HTML을 만든다.

## 0. 먼저 알아둘 개념

- **정적 export**: 서버가 없어서 `next.config`의 `redirects()`가 동작하지 않는다. 옛 주소 자리에 이동 페이지 파일을 직접 만들어야 한다.
- **meta refresh**: `<meta http-equiv="refresh" content="0; url=...">`는 브라우저가 0초 뒤 다른 주소로 옮기는 태그다.
- **canonical**: `<link rel="canonical">`은 "이 내용의 대표 주소"를 알려 준다. 검색엔진이 어느 주소를 남길지 판단할 때 쓴다. 여기서는 운영 주소(절대 URL)를 넣는다.
- **`trailingSlash: true`**: 모든 페이지가 `/경로/index.html`로 나온다. 그래서 `/tag/x/`는 `tag/x/index.html` 파일 하나가 된다.

## 1. 무엇이 바뀌었나 (파일 지도)

- `web/lib/legacy-list-redirects.ts`: 옛 주소 → 새 주소 표. 태그 20행, 홈 2~17쪽.
- `web/lib/legacy-list-redirects.test.ts`: 표가 원본(`_featured_tags`)과 어긋나지 않는지, 새 목록이 없는 조합을 건너뛰는지 확인한다.
- `web/scripts/gen-redirects.ts`: `postbuild`에서 실행되어 stub 파일을 만든다. 기존 글·독립 페이지 stub와 같은 검사를 거친다.
- 빌드 결과(이 워크트리의 `web/out/`): 태그 stub 디렉터리 20개, `page-2`~`page-17` 16개, 옛 글 주소 165개, 독립 페이지 2개(`about.html`, `portfolio.html`). 이동 페이지 HTML은 합계 203개다.

## 2. 핵심 코드 읽기

- 태그 표는 옛 `_featured_tags/*`의 `category`·`slug`를 그대로 옮겼다. 파일명에서 추측하지 않는다. 예: `gnl` → `get_next_line`, `linux` → `life`, `html_css` → `nodejs`.
- 옛 주소의 `_`는 `-`로 바뀐다. 코드 주석에 따르면 라이브에서 `/tag/42seoul-ft_cub3d/`는 404이고 `/tag/42seoul-ft-cub3d/`는 200이었다. 그래서 표의 `name`은 하이픈 주소다.
- 새 목록이 없는 태그 조합은 stub를 만들지 않는다. 없는 곳으로 보내지 않기 위해서다.
- 홈 번호: 옛 `/page-N/`을 새 `/page/N/`으로 보낸다. 1쪽은 옛 사이트에서도 `/`에만 있었으므로 `/page-1/`은 만들지 않는다. 범위는 옛 사이트에 실제 있던 2~17쪽으로 제한했다.
- `gen-redirects.ts`의 검사: 대상 파일이 있는지, `out/` 밖으로 나가지 않는지, 경로가 겹치지 않는지 본다. 쓸 때 `wx` 플래그를 써서 이미 있는 실제 페이지를 덮어쓰지 않는다. 하나라도 실패하면 빌드가 멈춘다.

## 3. 직접 확인하기

- `cd web && npm test`: 목록 표와 조합 처리 테스트를 실행한다.
- `npm run build` 후 `out/tag/42seoul-exam/index.html`에 `http-equiv="refresh"`와 `rel="canonical"`이 있는지 본다.
- `out/page-2/index.html`이 `/page/2/`로 이동하는지 본다.

## 4. 리뷰할 때 의심할 지점

- 같은 날 쓴 글의 정렬 순서가 옛 사이트와 새 사이트에서 다르다. 그래서 번호는 맞아도 4개 쪽의 글 구성은 다르다. 기존 HTML과 새 export의 글 링크를 대조해 확인했다.
- 이전 주소의 stub에는 대응하는 새 목록 주소를 canonical로 적었다. 글의 개별 주소는 기존 매핑을 사용한다.
- 테스트의 표 일치 검사는 원본 `_featured_tags/`가 있을 때만 실행된다(`skip`). 원본을 지우면 이 검사는 조용히 빠진다.

## 5. 남은 문제와 다음 작업

- 4개 쪽의 차이를 없애려면 같은 날 글의 정렬 기준을 옛 사이트와 맞추는 별도 작업이 필요하다.
- 검색엔진이 옛 주소를 어떻게 처리하는지는 배포 후 관찰이 필요하다. 이 문서는 그 결과를 확인하지 않았다.
