# 카테고리가 바뀐 옛 글 주소 12개 복원과 `/search.html` 별칭

- 브랜치: `fix/remaining-legacy-addresses` (base `feat/next-migration`)
- 한 줄 요약: 글의 카테고리를 바꾸기 **전** Jekyll 주소 12개를 명시 별칭 표로 새 글 경로에 연결했다. 빌드 때 이동 페이지(stub) 12개가 생기고, 옛 본문 링크 42개는 렌더 시 새 주소로 바뀐다. `/search.html`도 `/search/`로 보내는 stub를 추가했다.

## 0. 먼저 알아둘 개념

- **Jekyll permalink와 카테고리**: 이 블로그의 옛 글 주소는 `/<categories>/<년>/<월>/<일>/<파일명>.html` 모양이다. 주소에 카테고리가 들어가므로, 글의 front matter에서 `categories`만 바꿔도 **주소가 바뀐다**. 옛 주소는 그날부터 404가 된다.
- **정적 export와 stub**: GitHub Pages는 서버 코드를 실행하지 않는다. 그래서 Next.js의 `redirects()` 설정 대신, 옛 주소 위치에 `<meta http-equiv="refresh">` HTML 파일을 직접 만들어 이동시킨다. 이 파일을 여기서는 stub라고 부른다.
- **canonical**: stub 안의 `<link rel="canonical">`은 "이 내용의 대표 주소는 새 주소"라고 검색엔진에 알린다.
- **RSS GUID**: 피드 구독기는 글마다 붙은 `<guid>`로 "이미 읽은 글"을 구분한다. 값이 바뀌면 구독자에게 같은 글이 새 글처럼 다시 뜬다. 그래서 GUID는 글당 하나로 고정해 둔다.

## 1. 무엇이 바뀌었나 (파일 지도)

- `web/lib/legacy-post-aliases.ts` (새 파일): 옛 주소 12개 → 현재 글 `slugPath` 표와, 표를 검사해 `{source, destination}` 목록으로 바꾸는 함수.
- `web/lib/posts.ts`: `getRedirects()`가 글마다 현재 옛 주소 165개에 별칭 12개를 덧붙여 돌려준다.
- `web/lib/site-pages.ts`: `getSitePageRedirects()`에 `/search.html` → `/search/`를 추가했다.
- `web/scripts/gen-redirects.ts`: 코드 변경 없음(주석만). 위 두 목록을 그대로 받아 같은 검사로 stub를 만든다.
- 테스트: `legacy-post-aliases.test.ts`(새 파일 4개 테스트), `markdown.test.ts`(별칭 링크 변환 1개 추가, "매핑 안 되는 주소" 예시 교체), `site-pages.test.ts`(기대값 1행 추가).

## 2. 핵심 설계 판단

### 왜 자동 추론이 아니라 표인가

"파일명이 같으면 같은 글"로 추론하면 간단해 보인다. 하지만 이 저장소에는 `basic1.md`가 Python 글과 Swift 글에 모두 있다. 파일명만으로 연결하면 다른 글로 보낼 수 있다. 그래서 저장소 이력으로 확인한 12개만 표에 적었다.

| 옛 카테고리 | 바뀐 커밋 | 바뀐 것 | 그대로인 것 |
|---|---|---|---|
| `python` (6개) | `670900c` | `categories: python` → `etc`, 폴더 `_posts/python/basic/` → `_posts/etc/languages/` | 제목, front matter `date`, 파일명 |
| `swift` (6개) | `6ef2aba` | `categories: swift` → `ios` | 제목, `date`, 파일명 |

옛 주소의 날짜는 현재 주소와 같은 규칙(front matter `date`의 UTC 날짜)으로 계산한 값과 12개 모두 일치한다. 테스트도 "카테고리 세그먼트만 다르고 `/년/월/일/파일명.html`은 현재 주소와 같다"를 검사한다.

### 왜 `getRedirects()`에 합쳤나

`getRedirects()`는 이미 두 곳에서 쓰인다.

1. `gen-redirects.ts`: stub 파일 생성
2. `markdown.ts`의 링크 변환기: 본문 `<a href>`의 옛 주소를 새 경로로 교체

별칭을 이 목록에 넣으면 두 기능이 코드 수정 없이 함께 동작한다. 대상 파일 존재 확인, `out/` 밖 경로 차단, 경로 중복 확인, 기존 파일 덮어쓰기 금지(`wx` 플래그) 같은 검사도 그대로 적용된다.

### 왜 `Post.oldPath`는 건드리지 않았나

RSS GUID는 `getRedirects()`가 아니라 글의 `oldPath`(글당 하나인 현재 옛 주소)로 만든다. 별칭을 `oldPath`에 섞지 않아 GUID 30개가 기존 빌드와 같다. 구독자에게 같은 글이 다시 뜨지 않는다.

### 잘못된 표는 빌드를 멈춘다

`legacyPostAliasRedirects()`는 세 경우에 예외를 던진다. 조용히 건너뛰면 링크가 다시 죽은 채로 빌드가 통과하기 때문이다.

- 대상 글이 없다(글을 지우거나 옮긴 경우).
- 별칭이 어떤 글의 현재 옛 주소와 겹친다. 이 경우 같은 경로에 stub 두 개를 쓰려 한다.
- 별칭끼리 중복된다.

### `/search.html`은 "복원"이 아니라 "편의 별칭"

옛 Jekyll의 `search.html`은 front matter에 `permalink: /search/`가 있어 처음부터 `/search/`로만 게시됐다. 현재 라이브 `/search.html`은 404다. 따라서 이 stub는 사라진 주소를 되살리는 것이 아니다. 파일명대로 주소를 입력해도 검색으로 가게 하는 편의 기능이다. About·Portfolio의 `.html` stub와 같은 함수를 확장해 같은 검사를 받게 했다.

## 3. 직접 확인하기

```bash
cd web
npm test                 # 76개
npm run build            # postbuild 로그: stub 177/177, 페이지 stub 3/3, 목록 stub 36/36
```

- `out/python/2021/03/14/basic1.html`을 열면 `url=/posts/etc/languages/basic1/`로 이동한다.
- `out/posts/ios/swift/pushdata/index.html`의 본문 링크는 `/posts/ios/swift/viewwillapear/`를 가리킨다.
- `out/search.html` → `/search/`.

## 4. 검증 결과 (기존 빌드 `9ba1cdc` 출력과 비교)

- 새로 생긴 파일: stub 13개(별칭 12 + `/search.html`). 사라진 파일은 없다.
- 기존 stub 203개(글 165, 페이지 2, 목록 36)는 바이트 단위로 같다.
- 글 HTML의 `href` 차이는 11개 글에서 정확히 42개다. 모두 옛 주소에서 새 글 경로로 바뀐 것이고 다른 차이는 없다.
- `feed.xml`: GUID 30개는 같다. 본문 HTML 안 옛 링크 5개만 새 주소로 바뀌었다.
- `sitemap.xml`, `robots.txt`, `search-index.json`: 기존 빌드와 같다.

## 5. 리뷰할 때 의심할 지점

- 표는 손으로 관리한다. 앞으로 글의 카테고리를 또 바꾸면 그때의 옛 주소도 이 표에 직접 추가해야 한다.
- 이번 범위는 **본문에 링크로 남아 있던** 12개뿐이다. 카테고리 변경으로 바뀐 다른 옛 주소(본문에 링크가 없는 것)는 외부 북마크·검색 결과에 남아 있을 수 있다. 이 문서는 그 규모를 조사하지 않았다.
- stub의 meta refresh는 서버의 301 응답이 아니다. 검색엔진이 이를 어떻게 처리하는지는 배포 후 관찰해야 한다.
