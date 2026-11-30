# PR #3 — Next.js GitHub Pages 배포 · Jekyll URL 리다이렉트

> 대상 PR [#3 Next.js GitHub Pages 배포와 Jekyll URL 리다이렉트](https://github.com/kirkim/kirkim.github.io/pull/3) (base `feat/next-migration` ← head `feat/next-pages-deploy`, 고정 커밋 `2efece8532c31c7dfdfa08b271aa9993a9975d96`)
> 이 PR은 `09953b8`(PR #1) 위에서 분기한다. PR #2와는 **형제 관계**(둘 다 `09953b8`의 자식)라 두 PR은 서로를 포함하지 않는다.

## 0. 표기 규칙

- **[PR#3 도입]**: 이 PR에서 처음 나오는 것
- **[미리 도입]**: PR #1에 이미 있던 것을 이 PR이 활용하는 것
- 모든 코드 링크는 고정 SHA `2efece8`에 걸려 있다.

---

## 1. 한 줄 요약

Next 앱을 **Next.js 요청 처리 서버 없이 호스팅할 수 있는 정적 파일 묶음**(`out/`)으로 뽑아 GitHub Pages에 올릴 수 있게 했다. 옛 Jekyll 주소(`/c/2021/02/22/struct2.html`)로 들어오면 **새 주소로 자동 이동**하도록 작은 HTML 파일(stub)을 만든다. 실제 배포는 스위치가 켜질 때까지 막아 두어 라이브 Jekyll 사이트를 건드리지 않는다.

---

## 2. 웹 기초: 이 PR에 필요한 개념

### 2-1. 정적 export: 빌드에서 페이지 파일 만들기

- 요청 시 렌더링: 요청이 올 때 서버가 HTML을 만든다. Next.js 앱은 경로 단위로 빌드 시 생성과 요청 시 렌더링을 사용할 수 있다.
- **정적 사이트**: 빌드할 때 HTML 파일을 미리 전부 만든다. 호스팅은 파일만 내어 준다.
- GitHub Pages는 파일만 서빙한다. 그래서 Next를 `output: 'export'`로 설정해 `out/` 폴더에 정적 파일을 뽑아야 한다.

```ts
// next.config.ts
output: "export",
trailingSlash: true,
images: { unoptimized: true },
```

- `output: "export"`: 정적 파일 생성 모드.
- `trailingSlash: true`: 주소 끝에 `/`를 붙인다. 파일은 `posts/c/etc/struct2/index.html`로 만들어진다. 예: `/posts/c/etc/struct2/`.
- `images: { unoptimized: true }`: Next의 이미지 최적화는 서버가 필요하므로 끈다.

**대가**: 서버가 하던 일(이미지 최적화, 서버 리다이렉트, 요청마다 렌더링)을 쓸 수 없다. 그래서 리다이렉트를 다른 방법으로 해야 한다.

### 2-2. HTTP 응답으로 이동하기와 HTML을 읽고 이동하기

- 보통 "A 주소 → B 주소" 이동은 **서버가 301 응답**을 보내서 처리한다.
- 이 프로젝트의 GitHub Pages 정적 배포에서는 Next.js가 각 요청을 받아 301 응답을 만들 수 없다.
- 대안: 옛 주소 위치에 **작은 HTML 파일**을 두고, 그 안에서 브라우저가 새 주소로 가게 한다.

```html
<meta http-equiv="refresh" content="0; url=/posts/c/etc/struct2/">
```

- `http-equiv="refresh"`: 브라우저에게 "0초 뒤에 이 주소로 이동하라"고 지시하는 HTML 태그다. 브라우저가 이 태그를 읽고 실제로 이동한다.
- `<link rel="canonical" href="...">`: "이 페이지의 진짜 주소는 여기"라고 검색엔진에 알린다.

**정리**: 301은 **서버**가 이동을 말하고, meta-refresh는 **브라우저**가 HTML을 읽고 이동한다. 이 PR은 HTML 응답에 이동 지시와 함께 대표 주소를 제안하는 canonical 태그를 담는다.

### 2-3. 왜 리다이렉트가 중요한가

- 검색 결과와 외부 블로그가 옛 주소(`/c/2021/02/22/struct2.html`)를 가리키고 있다.
- 새 구조로 바꾸면 이 링크들이 전부 404가 된다. 기존 주소로 온 방문자가 글을 찾을 수 없게 된다.
- 옛 주소마다 stub를 두면 이 손실을 막을 수 있다.

### 2-4. 날짜 함정: UTC와 KST

- 파일명 날짜 `2021-02-23`은 **한국 시간(KST)** 기준이다.
- front matter의 `date: 2021-02-23 02:45:51 +0900`을 **UTC**로 바꾸면 `2021-02-22 17:45:51`이다. UTC 달력에서는 전날이다.
- 옛 Jekyll은 URL 날짜를 UTC 기준으로 만들었다. 그래서 KST 00:00 이상 09:00 미만에 쓴 글은 파일명 날짜와 URL 날짜가 **하루 어긋난다.**

```ts
new Date("2021-02-23 02:45:51 +0900").getUTCDate()  // 22 (UTC 기준 날짜)
```

### 2-5. 유니코드 정규화(NFC/NFD): 같은 글자가 다른 바이트

- 한글은 완성형 문자(NFC)나 분해된 자모(NFD)로 표현할 수 있다. 같은 글자로 보여도 서로 다른 바이트열이다.
- 로컬 macOS 작업 디렉터리에서 두 표현이 같은 이름으로 해석되더라도 Git과 Linux에서 서로 다른 경로로 처리될 수 있다. HTML에 적힌 이미지 URL과 배포 산출물의 이름이 맞지 않으면 404가 난다.
- DEPLOY.md는 이 문제를 **알려진 리스크**로 기록했다. (이 문서 작성 중 검증하지는 않았다.)

### 2-6. CI(GitHub Actions)와 "공존" 설계

- 지금 라이브 사이트는 Jekyll이다(PR 작성 시점의 GitHub Pages가 `master` 브랜치에서 Jekyll로 빌드해 게시).
- 새 배포를 잘못 켜면 라이브가 깨진다.
- 그래서 워크플로는 **워크플로가 시작되면 빌드와 검증을** 하고, **실제 배포는 `master` 브랜치이면서 변수가 `true`일 때만** 한다.

---

## 3. 이 PR에 들어간 코드 읽기

### 3-1. 파일 목록과 역할

| 파일 | 역할 | 상태 |
|---|---|---|
| `.github/workflows/next-pages.yml` | 빌드 · 검증 · 업로드 · 조건부 배포 | [PR#3 도입] |
| `web/DEPLOY.md` | 배포 절차, 롤백, 리스크 | [PR#3 도입] |
| `web/next.config.ts` | `output: 'export'` 등 정적 export 설정 | [PR#3 도입] |
| `web/package.json` | `postbuild` 스크립트 추가, `start` 제거 | [PR#3 도입] |
| `web/tsconfig.json` | `.ts` 확장자 import 허용 | [PR#3 도입] |
| `web/scripts/gen-redirects.ts` | 옛 URL마다 stub HTML 생성 | [PR#3 도입] |
| `web/lib/posts.ts` 의 `utcYmd()` | 구 URL 날짜를 UTC로 계산 | [PR#3 도입] |
| `getRedirects()` | 구 URL → 새 경로 목록 | [미리 도입: PR #1 → 이 PR에서 사용] |

### 3-2. 정적 export 설정: `web/next.config.ts`

[`output`·`trailingSlash`·`images` L5–L7](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/next.config.ts#L5-L7)

```ts
const nextConfig: NextConfig = {
  // GitHub Pages 정적 배포
  output: "export",            // L5
  trailingSlash: true,         // L6
  images: { unoptimized: true },  // L7
  ...
```

- 문법 한 줄씩
  - `const nextConfig: NextConfig`: 설정 객체. `NextConfig`는 타입이다.
  - `output: "export"`: 문자열 값. 정적 파일 생성 모드를 켠다.
  - `images: { unoptimized: true }`: 중첩 객체. 이미지를 있는 그대로 쓴다.
- 같은 파일의 `turbopack` 설정(PR #1 L4–L9)은 그대로 남아 있다.

### 3-3. 빌드 후 자동 실행: `web/package.json`

[`postbuild` L8](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/package.json#L8)

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "postbuild": "node --experimental-strip-types scripts/gen-redirects.ts",
  "lint": "eslint"
}
```

- npm 규칙: `build`가 끝나면 **이름이 `post` + `build`인 스크립트가 자동으로 실행**된다. 직접 호출하지 않아도 된다.
- `"start": "next start"`가 제거되었다. `output: 'export'`에서는 Node 서버가 없으므로 `next start`가 맞지 않는다. (커밋에 이유는 적혀 있지 않다. 정적 export와의 관계로 보이는 추정이다.)
- `node --experimental-strip-types`: Node 22.6 이상에서 `.ts` 파일의 타입 표시를 지우고 바로 실행한다. 별도의 TypeScript 컴파일러가 필요 없다.

### 3-4. `.ts` 확장자 import: `web/tsconfig.json`

[`allowImportingTsExtensions` L9](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/tsconfig.json#L9)

```ts
// web/scripts/gen-redirects.ts (L18)
import { getRedirects } from "../lib/posts.ts";
```

- 보통 TypeScript는 `import ... from "../lib/posts"`처럼 확장자 없이 쓴다.
- Node의 타입 제거 실행은 **실제 파일 이름(`.ts`)** 을 요구한다. 그래서 `.ts`를 붙여 import했고, TypeScript가 이를 허용하도록 `allowImportingTsExtensions`를 켰다.
- `noEmit: true`와 함께 써야 한다는 조건이 있다. 이 PR의 설정에는 이미 `noEmit: true`가 있다.

### 3-5. 날짜 계산: `lib/posts.ts`의 `utcYmd`

[`utcYmd` L52–L69](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/lib/posts.ts#L52-L69) · [사용 L89](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/lib/posts.ts#L89) · [`oldPath` L99](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/lib/posts.ts#L99)

```ts
function utcYmd(fmDate: unknown, fallback: { y: string; m: string; d: string }) {
  let dt: Date | null = null;
  if (fmDate instanceof Date && !Number.isNaN(fmDate.valueOf())) {
    dt = fmDate;
  } else if (typeof fmDate === "string") {
    const parsed = new Date(fmDate);
    if (!Number.isNaN(parsed.valueOf())) dt = parsed;
  }
  if (!dt) return fallback;
  return {
    y: String(dt.getUTCFullYear()),
    m: String(dt.getUTCMonth() + 1).padStart(2, "0"),
    d: String(dt.getUTCDate()).padStart(2, "0"),
  };
}
```

- 문법 한 줄씩
  - `unknown`: "타입을 아직 모른다"는 TypeScript 타입. 쓰기 전에 `instanceof`나 `typeof`로 좁혀야 한다.
  - `fmDate instanceof Date`: 값이 `Date` 객체인지 검사한다. front matter의 날짜가 YAML 파서에 의해 `Date`로 바뀌는 경우를 처리한다.
  - `Number.isNaN(x.valueOf())`: 잘못된 날짜(Invalid Date)를 걸러낸다.
  - `getUTCFullYear()`, `getUTCMonth()`, `getUTCDate()`: **UTC 기준** 년·월·일. `getFullYear()`(로컬 시간)와 다르다.
  - `padStart(2, "0")`: 한 자리 수를 `"02"`처럼 두 자리로 맞춘다.
- **입력 → 출력 예시 (실행해 확인함)**
  - 입력: `web/content/posts/c/etc/2021-02-23-struct2.md`, `date: 2021-02-23 02:45:51 +0900`
  - `utcYmd` 출력: `2021/02/22`
  - 결과 `oldPath`: `/c/2021/02/22/struct2.html`
- 표시용 날짜(`post.date`)는 **파일명 기준 KST**로 그대로 둔다. URL 계산에만 UTC를 쓴다. 한 번 계산한 값을 두 용도에 섞지 않은 것이 설계의 핵심이다.

### 3-6. 배포 워크플로: `.github/workflows/next-pages.yml`

[`on` L8](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/.github/workflows/next-pages.yml#L8-L13) · [`permissions` L15–L16](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/.github/workflows/next-pages.yml#L15-L16) · [`build` L23](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/.github/workflows/next-pages.yml#L23-L46) · [`deploy` 조건 L50–L51](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/.github/workflows/next-pages.yml#L50-L62)

```yaml
on:
  push:
    branches: [master]
  pull_request:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    ...
      - run: npm ci --legacy-peer-deps
      - run: npm run build
      - name: Verify export ...
        run: |
          test -f out/index.html
          test -n "$(find out/assets/img -type f -print -quit)"
          test -n "$(find out/posts -type f -name index.html -print -quit)"
          if [ -n "$(find out -type l)" ]; then ... exit 1; fi
      - uses: actions/upload-pages-artifact@v4
        with:
          path: web/out

  deploy:
    if: ${{ vars.ENABLE_PAGES_DEPLOY == 'true' && github.ref == 'refs/heads/master' }}
    needs: build
    permissions:
      pages: write
      id-token: write
    ...
      - id: deployment
        uses: actions/deploy-pages@v4
```

- 문법(YAML) 한 줄씩
  - `키: 값`과 **들여쓰기**로 구조를 나타낸다. 들여쓰기가 곧 소속이다.
  - `- 항목`: 목록 항목. `- run: ...`은 "단계 하나"다.
  - `uses:`: 다른 사람이 만든 **액션**(재사용 단위)을 가져온다. `@v4`는 버전이다.
  - `run:`: 셸 명령을 직접 실행한다.
  - `${{ ... }}`: GitHub Actions의 표현식. `vars.ENABLE_PAGES_DEPLOY`는 저장소 변수 값을 읽는다.
  - `needs: build`: `build`가 성공해야 `deploy`가 실행된다.
- 트리거(`on`)
  - `push` on `master`: 머지 후 배포 후보
  - `pull_request`: PR마다 빌드만 검증
  - `workflow_dispatch`: 탭에서 수동 실행
- **권한 최소화**
  - 기본 권한은 `contents: read`(읽기만).
  - 배포 잡에만 `pages: write`와 `id-token: write`를 준다. 쓰기 권한이 필요한 곳에만 있다.
- **검증 단계**의 의미
  - `test -f out/index.html`: 홈 HTML이 있는가
  - `find out/assets/img -type f`: 이미지가 **실제 파일**로 있는가 (심링크가 아님)
  - `find out -type l`: 심링크가 하나라도 남았으면 실패
- **배포 조건**: `master` 브랜치 **그리고** `ENABLE_PAGES_DEPLOY == 'true'`일 때만 `deploy`가 돈다. PR에서는 빌드만 한다.

### 3-7. 옛 URL stub 생성: `web/scripts/gen-redirects.ts`

[`import` L18](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/scripts/gen-redirects.ts#L18) · [`stubHtml` L35](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/scripts/gen-redirects.ts#L35-L50) · [`main` L54](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/scripts/gen-redirects.ts#L54) · [`relPath` L89](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/scripts/gen-redirects.ts#L89) · [`flag: "wx"` L105](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/scripts/gen-redirects.ts#L105) · [`main()` L120](https://github.com/kirkim/kirkim.github.io/blob/2efece8532c31c7dfdfa08b271aa9993a9975d96/web/scripts/gen-redirects.ts#L120)

핵심 부분만 발췌한다.

```ts
function stubHtml(relPath: string): string {
  const rel = htmlAttr(relPath);
  const abs = htmlAttr(SITE_URL + relPath);
  return `<!doctype html>
<html lang="ko">
<head>
<meta http-equiv="refresh" content="0; url=${rel}">
<link rel="canonical" href="${abs}">
<title>이동 중…</title>
</head>
<body>
<p>이 글은 이동했습니다. ... <a href="${rel}">여기</a>를 클릭하세요.</p>
</body>
</html>
`;
}
```

```ts
for (const { source, destination } of redirects) {       // getRedirects() 결과 순회
  const segs = destination.replace(/^\/posts\//, "").replace(/\/+$/, "").split("/");
  const targetFile = path.join(OUT_DIR, "posts", ...segs, "index.html");
  if (!fs.existsSync(targetFile)) { problems.push(...); continue; }
  const relPath = `/posts/${segs.map(encodeURIComponent).join("/")}/`;
  const stubPath = path.resolve(OUT_DIR, source.replace(/^\/+/, ""));
  ...
  fs.writeFileSync(stubPath, stubHtml(relPath), { flag: "wx" });
}
```

- 문법 한 줄씩
  - `` `...${rel}...` ``: 여러 줄 템플릿 문자열. HTML을 통째로 만든다.
  - `htmlAttr()`: `&`, `<`, `>`, `"`, `'`를 HTML 엔티티로 바꾼다. 속성 값이 깨지거나 주입되지 않도록 한다.
  - `.replace(/^\/posts\//, "")`: 정규표현식으로 앞부분을 지운다.
  - `path.join(...)`: 운영체제에 맞게 경로를 합친다.
  - `...segs`: 배열을 인자 여러 개로 펼친다.
  - `segs.map(encodeURIComponent)`: 각 조각을 URL 안전 문자열로 바꾼다. `#`는 `%23`, `?`는 `%3F`가 된다. 괄호 `()`는 그대로 둔다.
  - `{ flag: "wx" }`: `w`(쓰기) + `x`(**파일이 이미 있으면 실패**). 같은 주소로 두 글이 매핑되면 조용히 덮어쓰지 않고 실패한다.
  - `process.exit(1)`: 문제가 있으면 빌드를 실패로 만든다.
- **입력 → 출력 예시 (실제 빌드 결과 확인함)**
  - 입력 매핑: `{source: "/c/2021/02/22/struct2.html", destination: "/posts/c/etc/struct2"}`
  - 생성 파일: `out/c/2021/02/22/struct2.html`
  - 파일 내용의 핵심: `<meta http-equiv="refresh" content="0; url=/posts/c/etc/struct2/">`, `<link rel="canonical" href="https://kirkim.github.io/posts/c/etc/struct2/">`
- **브라우저 동작**: 옛 주소를 열면 stub가 뜨고, 브라우저가 0초 뒤 `/posts/c/etc/struct2/`로 이동한다. canonical은 검색 서비스에 새 URL을 대표 주소로 제안한다.

---

## 4. 검증: 이 문서 작성 중 실제로 확인한 것

| 확인 항목 | 방법 | 결과 |
|---|---|---|
| `2efece8` 빌드 성공 | 커밋을 임시 폴더에 풀고 `npm ci`, `npm run build` | 성공. TypeScript 단계 통과 |
| stub 생성 개수 | 빌드 로그의 `postbuild` 출력 | `[gen-redirects] stub 생성: 165/165` |
| `out/` 안 심링크 | `find out -type l` | 0개 |
| `out/assets/img` 실파일 | `find out/assets/img -type f` | macOS 작업 트리 기준 536개 |
| 홈·글 HTML 존재 | `out/index.html`, `out/posts/c/etc/struct2/index.html` | 존재 |
| 구 URL 날짜 계산 | `getAllPosts()` 실행 | `struct2`의 `oldPath` = `/c/2021/02/22/struct2.html` (PR #1에서는 `02/23`이었음) |
| 165개 전체와 라이브 sitemap 대조 | `https://kirkim.github.io/sitemap.xml` 를 가져와 비교 | UTC 계산 **165/165 일치** |

- 라이브 sitemap 대조는 확인 시점의 공개 사이트 기준이다. 사이트가 바뀌면 결과도 달라질 수 있다.
- PR #2와의 병합 충돌 여부도 확인했다. `4f48d37`과 `2efece8`을 합치는 `git merge-tree`는 충돌 없이 끝났다. 실제 병합은 하지 않았다.

---

## 5. 이 PR에서 한 선택과 이유

- **공존 설계**: PR에서 산출물을 빌드하고 검증한다. 운영 배포는 브랜치와 변수 조건을 만족할 때만 수행한다.
- **stub 방식**: 서버 리다이렉트가 없는 정적 호스팅에서 가장 단순한 대안이다.
- **UTC 날짜 계산, 표시는 KST**: 옛 URL과 맞추면서 화면 날짜는 작성 날짜와 같게 유지한다.
- **`wx` 플래그와 실패 처리**: 매핑이 잘못되면 조용히 틀린 파일을 만들지 않고 빌드를 멈춘다.
- **권한 최소화**: 쓰기 권한은 배포 잡에만 준다.

---

## 6. 빌드와 브라우저: 언제 무엇이 실행되나

| 단계 | 실행 위치 | 하는 일 |
|---|---|---|
| `next build` | CI 서버 또는 로컬 | 정적 HTML과 `out/` 생성 |
| `postbuild` | CI 서버 또는 로컬 | 165개 stub 생성 |
| `actions/upload-pages-artifact` | CI | `web/out`을 업로드 |
| `actions/deploy-pages` (조건 충족 시) | CI → GitHub Pages | 파일을 공개 사이트에 게시 |
| 옛 URL 접속 | 방문자 브라우저 | stub 로드 → meta-refresh로 새 주소 이동 |

- 이 이동을 위해 방문자 브라우저는 `gen-redirects.ts`를 실행하지 않는다. 빌드에서 이미 만들어 둔 HTML의 이동 지시를 읽는다.

---

## 7. 코드 따라 읽는 순서

1. `web/next.config.ts` L5–L7 — 정적 export 설정.
2. `web/package.json` L8 — `build` 뒤에 `postbuild`가 붙는 방식.
3. `web/lib/posts.ts` L52–L65, L89, L99 — 구 URL 날짜가 UTC로 바뀌는 지점.
4. `web/scripts/gen-redirects.ts` L35–L50 (stub 모양), L54–L120 (매핑 루프와 `wx`).
5. `.github/workflows/next-pages.yml` — 빌드 검증, 업로드, 배포 조건.
6. `web/DEPLOY.md` — 실제 전환 절차와 롤백.

---

## 8. 확인 방법

```bash
git worktree add --detach ../kirkim-pr-03 2efece8
cd ../kirkim-pr-03/web
npm ci --legacy-peer-deps
npm run build                       # 마지막에 "stub 생성: 165/165"가 나와야 함
find out -type l | wc -l            # 0 이어야 함
cat out/c/2021/02/22/struct2.html   # meta refresh가 /posts/c/etc/struct2/ 를 가리켜야 함
python3 -m http.server 5055 --directory out
# 브라우저에서 http://localhost:5055/c/2021/02/22/struct2.html 을 열면 새 주소로 이동한다
```

- 주의: 생성기가 이동 대상에 끝 슬래시를 붙인다. 로컬 정적 서버는 그 주소에 해당하는 디렉터리의 `index.html`을 제공한다.

---

## 9. 리뷰 시 볼 것 (가장 중요한 순서)

1. **머지하면 라이브가 깨지는가?** 통합 브랜치에 머지해도 Next.js 배포 조건은 충족되지 않는다. `master`에서는 배포 변수가 켜져 있을 때 Next.js 배포 잡이 실행된다. 다만 저장소 설정에서 Pages 소스를 바꾸는 순간 라이브가 바뀐다. DEPLOY.md의 절차대로만 바꾼다.
2. **리다이렉트가 실제로 동작하는가?** 빌드된 stub의 `refresh` 대상이 실제 파일과 맞는가. 이 PR은 165/165 생성을 로그로 보여 준다.
3. **검증 수치에 근거가 있는가?** "165/165 일치"는 라이브 sitemap과 대조한 결과다. (위 4절에서 재현했다.)
4. **권한이 최소인가?** `contents: read` 기본, 쓰기 권한은 `deploy` 잡에만.
5. **알려진 리스크가 남아 있는가?** NFC/NFD 이미지 경로는 배포 후 확인이 필요하다고 DEPLOY.md에 적혀 있다.

## 10. 공식 문서

- 정적 export에서 지원하는 기능과 빌드 결과를 확인한다. [Next.js Static Exports](https://nextjs.org/docs/app/guides/static-exports)
- 빌드 결과를 업로드하는 액션과 실제 배포하는 액션의 역할을 확인한다. [GitHub Pages 커스텀 워크플로](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
