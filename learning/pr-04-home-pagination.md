# PR #4 — 홈 글 목록 페이지네이션

- PR: https://github.com/kirkim/kirkim.github.io/pull/4 · base `feat/next-migration` ← head `feat/home-pagination`
- 커밋: [`583cf1d`](https://github.com/kirkim/kirkim.github.io/commit/583cf1d90a2114d579134a16f8b23344a12c1da5) `[refactor]` 글 목록 렌더링을 컴포넌트로 분리 · [`d26b79b`](https://github.com/kirkim/kirkim.github.io/commit/d26b79bf72f5f46ddd0fc9cf99fa59f3d662ff51) `[feat]` 홈 글 목록에 정적 페이지네이션 추가 (최종)
- 한 줄 요약: 글 목록이 165편 전부를 한 페이지에 보여주던 것을, 구 Jekyll 사이트처럼 **10편씩** 나눠 `/`(1쪽), `/page/2`, … `/page/17`로 제공한다.

## 0. 먼저 알아둘 개념

### 0-1. 동적 URL과 빌드 시점

`app/page/[page]/page.tsx`는 `[page]`라는 **동적 세그먼트**다. `/page/2`, `/page/3`처럼 어떤 값이 와도 같은 파일이 처리한다. 문제는 정적 배포다. 서버가 요청마다 HTML을 만드는 구조가 아니므로, **어떤 URL이 존재할지를 빌드 때 미리 알려 줘야 한다.** 이를 위해 `generateStaticParams()`가 있고, 빌드는 여기서 돌려준 값마다 페이지를 미리 만든다.

`export const dynamicParams = false`는 "목록에 없는 값은 404로 처리하라"는 뜻이다. 기본값(`true`)이면 목록에 없는 값도 요청 때 만들려고 하는데, 정적 export에서는 이 기능을 쓸 수 없다. 그래서 이 값을 명시한다.

### 0-2. 1부터 세는 번호와 `slice`

사람은 "1페이지"부터 센다. 배열 인덱스는 0부터 센다. 이 차이를 한 곳에서 처리한다.

```ts
// web/lib/pagination.ts:10-13
export function getPageItems<T>(items: T[], page: number): T[] {
  const start = (page - 1) * POSTS_PER_PAGE;
  return items.slice(start, start + POSTS_PER_PAGE);
}
```

`slice(start, end)`는 `start`는 **포함**하고 `end`는 **포함하지 않는다.** 글이 165편이면 전체 페이지는 `ceil(165 / 10) = 17`쪽이다.

| 페이지 | `start` | `slice(start, start + 10)` | 개수 |
|---|---|---|---|
| 1 | 0 | `slice(0, 10)` | 10 |
| 2 | 10 | `slice(10, 20)` | 10 |
| 17 | 160 | `slice(160, 170)` | 5 (배열 끝에서 잘림) |

마지막 페이지처럼 개수가 모자라도 `slice`는 에러 없이 남은 만큼만 돌려준다.

### 0-3. 구조 분해, `Array.from`, `await params`

- **구조 분해와 `await`**: `const { page: raw } = await params;`는 두 단계와 같다.
  ```ts
  const resolved = await params; // params는 Promise다. 값이 준비될 때까지 기다린다.
  const raw = resolved.page;     // 그 객체에서 page 속성을 꺼내 raw에 담는다.
  ```
  Next.js 16에서 `params`는 **Promise**다. 예전 버전처럼 객체를 바로 받는 예제를 그대로 따라 하면 어긋난다.
- **`Array.from`**: `Array.from({ length: 16 }, (_, i) => ...)`은 길이 16짜리 배열을 만들고, 각 칸에 화살표 함수의 결과를 채운다. `_`는 쓰지 않는 값을 뜻하는 관례적 이름이고, `i`는 0부터의 순번이다.
- **JSX 안의 `{}`**: 중괄호 안은 JS 식이다. `{posts.map(...)}`은 배열을 `<li>` 목록으로 바꾸고, `{hasPrev ? ... : ...}`은 조건에 따라 다른 요소를 고른다.

### 0-4. 서버 컴포넌트를 공유하는 방식과 `Link`

App Router의 컴포넌트는 기본이 **서버 컴포넌트**다. `"use client"`가 없으면 브라우저로 코드가 가지 않고 빌드(또는 서버) 시점에만 실행된다. 이 PR의 `PostList`와 `Pagination`은 둘 다 이 방식이다.

- `PostList`는 홈(`/`)과 `/page/N`이 **함께** 쓴다. 그래서 목록 마크업을 `_components/PostList.tsx`로 뺐다(`583cf1d`).
- `Link`는 Next.js가 제공하는 링크다. 최종적으로 `<a href>`를 만들되, 같은 사이트 안에서는 미리 불러오기(prefetch)와 화면 전환을 돕는다. 이 PR은 페이지 이동을 `Link`로 만든다.
- 정적 배포 설정(`trailingSlash: true`, PR #3)과 결합하면 `<Link href="/page/2">`는 `/page/2/`로 출력된다. 이 브랜치 단독에는 그 설정이 없으므로 `/page/2`로 출력된다.

## 1. 무엇이 바뀌었나 (파일 지도)

- [`web/app/_components/PostList.tsx` L5-L28](https://github.com/kirkim/kirkim.github.io/blob/583cf1d90a2114d579134a16f8b23344a12c1da5/web/app/_components/PostList.tsx#L5-L28) — 글 한 줄(배지·날짜·제목·부제) 목록. 홈과 페이지네이션이 공유한다. (`583cf1d`에서 추출, `d26b79b`에서 변경 없음)
- [`web/app/page.tsx` L4](https://github.com/kirkim/kirkim.github.io/blob/d26b79bf72f5f46ddd0fc9cf99fa59f3d662ff51/web/app/page.tsx#L4) — 홈은 `PostIndex`에 `page={1}`을 넘기는 것이 전부다.
- [`web/app/_components/PostIndex.tsx` L6-L22](https://github.com/kirkim/kirkim.github.io/blob/d26b79bf72f5f46ddd0fc9cf99fa59f3d662ff51/web/app/_components/PostIndex.tsx#L6-L22) — 헤더, 목록(`getPageItems`), 페이지 네비게이션을 조립한다.
- [`web/lib/pagination.ts` L1-L28](https://github.com/kirkim/kirkim.github.io/blob/d26b79bf72f5f46ddd0fc9cf99fa59f3d662ff51/web/lib/pagination.ts#L1-L28) — 페이지당 개수(`POSTS_PER_PAGE = 10`, L2), 전체 페이지 수(L5-L7), 구간 계산(L10-L13), URL 생성(L16-L18), 번호 검증(L24-L28).
- [`web/app/page/[page]/page.tsx` L1-L56](https://github.com/kirkim/kirkim.github.io/blob/d26b79bf72f5f46ddd0fc9cf99fa59f3d662ff51/web/app/page/%5Bpage%5D/page.tsx#L1-L56) — `/page/N` 라우트. `dynamicParams`(L8), `_empty` 자리표시(L14-L27), `generateStaticParams`(L28-L32), `generateMetadata`, 페이지 본문과 404 처리(L52-L53).
- [`web/app/_components/Pagination.tsx` L5-L51](https://github.com/kirkim/kirkim.github.io/blob/d26b79bf72f5f46ddd0fc9cf99fa59f3d662ff51/web/app/_components/Pagination.tsx#L5-L51) — 이전/다음 링크와 현재 위치 표시. 1쪽뿐이면 `nav`를 그리지 않는다(L12).

## 2. 핵심 코드 읽기

### 2-1. 페이지 수와 정적 경로 만들기

```ts
// web/app/page/[page]/page.tsx:28-32 (주석 생략)
export function generateStaticParams() {
  const total = totalPages();
  if (total < 2) return [{ page: EMPTY_PLACEHOLDER }];
  return Array.from({ length: total - 1 }, (_, i) => ({ page: String(i + 2) }));
}
```

- 전체 페이지가 17쪽이면 `length`는 16이다. `i`가 0부터 15까지이므로 `i + 2`는 2부터 17까지다. 1쪽은 홈이 정식 주소라 만들지 않는다.
- 결과는 `[{ page: "2" }, …, { page: "17" }]`이다. URL 세그먼트는 항상 문자열이므로 `String(...)`으로 바꾼다.
- 글이 1~10편이면 전체 페이지는 1쪽뿐이라 `length`가 0이 된다. 빈 배열은 정적 export에서 실패로 처리되므로, `total < 2` 분기가 이 경우를 따로 막는다. 아래 2-3에서 다룬다.

### 2-2. 번호 검증: 정규식과 범위

```ts
// web/lib/pagination.ts:24-28
export function parsePageParam(raw: string, totalPages: number): number | null {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const page = Number(raw);
  return page <= totalPages ? page : null;
}
```

- `"2"`는 통과, `"02"`(앞자리 0), `"1.5"`, `"abc"`, `"0"`은 정규식에서 막힌다.
- 통과한 값도 전체 페이지 수를 넘으면 `null`이다.
- 페이지 본문(`page.tsx` L52-L53)은 `page === null || page < 2`일 때 `notFound()`를 부른다. 1쪽의 정식 주소는 `/`이다. `/page/1`은 생성 목록에 없고 요청 시 404로 응답한다. 본문의 `page < 2` 검사도 1쪽 렌더링을 막는다.
- `generateMetadata`(같은 파일)도 같은 검사를 쓰며, 검사에 걸리면 기본 `<title>`을 쓴다.

### 2-3. 글이 1~10편일 때의 `_empty`

```ts
// web/app/page/[page]/page.tsx:14-15 (주석 생략)
/** 글이 한 페이지 분량 이하일 때만 쓰는 예약 자리표시 세그먼트 (숫자가 아님). */
const EMPTY_PLACEHOLDER = "_empty";
```

- 글이 1~10편이면 만들 번호가 없다. 빈 배열을 돌려주면 정적 export가 실패한다. 이 PR을 #2·#3과 합친 상태에서 **글 1편**으로 실패를 재현했다.
- 그래서 빈 배열 대신 숫자가 아닌 `"_empty"` 하나를 넘긴다. `parsePageParam`을 통과하지 못하므로 `notFound()`가 호출되고, `/page/_empty/index.html`에는 `noindex`가 붙은 404 화면이 생긴다.
- `[{ page: "1" }]`을 넘기면 정적 빌드는 통과하지만, 홈 주소로 예약해 둔 숫자 경로에 `out/page/1/index.html`이 생긴다. 정적 호스트에서 이 파일을 요청하면 404 화면이 HTTP 200으로 제공될 수 있다.
- `_empty` 경로는 **링크가 없다.** 다만 정적 호스트는 파일이 있으면 화면과 무관하게 HTTP 200으로 응답할 수 있다. 이 차이는 의도된 것으로 남긴다.

### 2-4. 목록과 네비게이션이 같은 화면을 쓰는 방식

```tsx
// web/app/_components/PostIndex.tsx:18-19
<PostList posts={getPageItems(posts, page)} />
<Pagination page={page} totalPages={totalPages} />
```

홈과 `/page/N`은 모두 `PostIndex`를 호출한다. 차이는 `page` 값뿐이다. 정렬은 기존 `getAllPosts()`(날짜 내림차순)를 그대로 쓰며, 이 PR에서 바꾸지 않았다.

```tsx
// web/app/_components/Pagination.tsx:24-27 (이전 링크, 요약)
{hasPrev ? (
  <Link href={pageHref(page - 1)} rel="prev" className={linkClass}>← 이전 페이지</Link>
) : (
  <span aria-hidden="true" className={disabledClass}>← 이전 페이지</span>
)}
```

- **첫 쪽**(1쪽)에서는 "이전"만 링크가 없고 흐린 글자가 된다. "다음"은 링크다.
- **마지막 쪽**(17쪽)에서는 "다음"만 링크가 없다. "이전"은 링크다.
- 1쪽뿐인 경우에는 둘 다 없으므로 `nav` 자체를 그리지 않는다(L12).
- `pageHref(1)`은 `/`를 돌려준다. 그래서 2쪽의 "이전"은 `/page/1`이 아니라 `/`로 간다.

## 3. 검증: PR 기준으로 이미 확인한 것과 재현 절차

### 3-1. 확인 결과

- `npm ci --legacy-peer-deps` → `npm run build` → `npx tsc --noEmit` → `npm run lint` 모두 통과.
- 리팩터 보존: `583cf1d` 전후의 홈 `<main>` HTML을 빌드 해시를 지우고 비교하면 바이트 동일.
- `next start` 응답: `/`, `/page/2`, `/page/17` → 200. `/page/18`, `/page/1`, `/page/02`, `/page/abc`, `/page/0`, `/page/2/3` → 404(+noindex).
- 정렬: 1~17쪽의 글 링크를 순서대로 이으면 165개가 기존 홈 목록과 순서까지 같고, 중복은 0이다.
- `<title>`: `/page/5`는 "글 목록 5페이지 · KirKim", 자리표시는 "KirKim".
- #2·#3과 결합한 정적 export
  - 165편: `out/page/2`~`out/page/17`만 생기고 `/page/1`, `/page/18`은 없다. 링크는 `/page/2/` 형태다.
  - 1편: 기존 코드는 빈 배열로 빌드가 실패한다(재현). `_empty` 적용 뒤에는 성공하고 `out/page/_empty/`만 생긴다. 404 화면에 `noindex`가 붙고, 홈에 페이지 링크는 없다.
  - 10편과 11편: `_empty` 적용 뒤 빌드가 성공한다. 11편은 2쪽이 생긴다.
- `git merge-tree`: PR #2(`feat/site-shell`), PR #3(`feat/next-pages-deploy`)과 충돌이 없다.
- 결합 빌드에서 기존 글 리다이렉트 165개가 생성됐고 목록의 글 링크 165개가 각각 실제 글 HTML을 가리켰다.

### 3-2. 재현 절차 (리뷰어가 직접 돌릴 것)

1. 이 PR만: `cd web && npm ci --legacy-peer-deps && npm run build && npx tsc --noEmit && npm run lint`.
2. 실행 확인: `npm run start` 후 `curl -o /dev/null -w "%{http_code}" http://localhost:3000/page/2`(200), `/page/1`(404), `/page/18`(404).
3. 글 수 대조: 17쪽의 마지막 페이지에 글이 5편인지 확인한다(165 − 160).
4. #3과 합친 뒤: `output: "export"`로 빌드하고 `out/page/` 아래 생성 목록을 본다. `/page/1`이 없고 `/page/2/`~`/page/17/`이 있는지 확인한다.
5. 빈 배열 재현: #3 조합에서 `_empty` 분기를 빼고 글 1편 상태로 빌드하면 실패해야 한다. 1·10·11편에서 `_empty` 분기를 넣은 상태로 빌드가 성공하는지도 확인한다.

## 4. 리뷰할 때 의심할 지점

- **마지막 페이지 누락·중복**: 글 수가 10의 배수일 때(160편)와 아닐 때(165편) 모두 확인한다. `slice`의 `end`를 `start`로 잘못 쓰면 0편이 나온다.
- **1쪽 처리**: `/page/1`이 404인지, 2쪽의 "이전"이 `/page/1`이 아니라 `/`인지 본다.
- **잘못된 번호**: `02`, `1.5`, `0`, 범위 밖 값이 모두 404인지 본다.
- **`_empty`의 응답**: 정적 호스트에서는 파일이 있으므로 HTTP 200이 될 수 있다. 화면은 404이고 `noindex`다. 링크가 없으니 노출은 낮지만, 의도된 차이인지 확인한다.
- **회귀**: 기존 165개 글의 URL(`/posts/...`)과 정렬이 바뀌지 않았는지 본다. 이 PR은 목록만 바꾼다.
- **작성 시점 의존**: 정적 목록이라 빌드 뒤에 추가된 글은 다음 빌드 전까지 보이지 않는다.

## 5. 남은 문제와 다음 작업

- 글 0편은 이 PR의 범위가 아니다. 기존 글 라우트에 별도의 제약이 있어 따로 다룬다.
- 구 Jekyll 목록 주소 `/page-N/`의 리다이렉트는 배포 전환 백로그에 남겼다.
- #3의 `trailingSlash: true` 설정을 적용하면 최종 목록 주소 끝에 슬래시가 붙는다.
- 태그 페이지와 글 내 이전/다음 링크는 아직 없다. 이번 PR은 글 목록 페이지네이션만 다룬다.
- PR #2의 카테고리 페이지는 목록 마크업을 따로 가지고 있다. 나중에 `PostList`로 통합할 수 있다.
