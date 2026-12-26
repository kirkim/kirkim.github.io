# PR #16 — sitemap에 독립 페이지와 태그 목록 추가

[PR #16](https://github.com/kirkim/kirkim.github.io/pull/16) · [구현 커밋 `acc289b`](https://github.com/kirkim/kirkim.github.io/commit/acc289b6315f583031b1e3fae4cbe93f5c2e9cd9)
검색엔진에 알려 주는 `sitemap.xml`에 About·Portfolio와 카테고리별 태그 목록 20개를 더했다. 헤더 메뉴와 정적 라우트가 쓰는 함수에서 주소를 가져온다.

## 0. 먼저 알아둘 개념

- **sitemap.xml** — 검색엔진에게 "색인했으면 하는 주소 목록"을 XML로 알려 준다. 주소가 목록에 없어도 검색엔진이 링크로 찾을 수는 있다. 목록은 발견을 돕는 용도다. 자세한 기준은 [PR #13 학습 문서](https://github.com/kirkim/kirkim.github.io/blob/docs/learning/learning/pr-13-sitemap-robots.md)에 있다.
- **메타데이터 라우트** — Next.js의 `app/` 아래 `sitemap.ts`, `robots.ts`는 페이지가 아니라 파일을 만드는 함수다. 함수가 반환한 배열이 `out/sitemap.xml`이 된다.
- **정적 export와 `generateStaticParams`** — 이 사이트는 `output: "export"`로 빌드한다. 서버가 요청을 받아 페이지를 만드는 것이 아니라, 빌드할 때 모든 주소의 HTML을 미리 쓴다. 동적 경로(`[tag]`)는 어떤 값들을 만들지 `generateStaticParams()`가 빌드 시점에 알려 줘야 한다. 태그 목록 페이지가 이 함수를 쓴다.
- **canonical** — 같은 내용이 여러 주소에서 열릴 때 "정식 주소는 이것"이라고 적는 `<link rel="canonical">` 태그다. sitemap 주소와 이 태그가 가리키는 주소가 같아야 검색엔진이 혼란스러워하지 않는다.
- **trailingSlash와 URL 인코딩** — `next.config.ts`의 `trailingSlash: true`에 따라 정적 파일 주소는 `/about/`처럼 끝에 `/`가 붙는다. 한글이나 공백은 URL에서 `%ED%95%9C...`처럼 바뀌어야 한다. 이 변환을 `encodeURIComponent`가 한다. `encodeURIComponent`는 문자열 한 조각을 URL에 안전한 모양으로 바꾸는 내장 함수다.
- **배열 변환** — `map`은 원소를 하나씩 변환하고, `flatMap`은 변환한 배열을 한 번 펼쳐 합친다. `[...new Set(paths)]`는 중복을 제거한 경로를 다시 배열로 만든다. `Omit<SitemapInput, "siteUrl">`는 입력 타입에서 `siteUrl` 필드를 뺀 타입이다.

## 1. 무엇이 바뀌었나 (파일 지도)

- [`web/app/sitemap.ts` L1–L21](https://github.com/kirkim/kirkim.github.io/blob/acc289b6315f583031b1e3fae4cbe93f5c2e9cd9/web/app/sitemap.ts#L1-L21) — 실데이터를 모아 `buildSitemap`에 넘긴다. 이 PR에서 `sitePages`와 `categoryTags` 두 줄을 더했다.
- [`web/lib/sitemap.ts` L4–L68](https://github.com/kirkim/kirkim.github.io/blob/acc289b6315f583031b1e3fae4cbe93f5c2e9cd9/web/lib/sitemap.ts#L4-L68) — 포함 기준 주석, 입력 타입, 경로 목록을 만드는 순수 함수. 파일을 읽지 않는다.
- [`web/lib/sitemap.test.ts` L1–L80](https://github.com/kirkim/kirkim.github.io/blob/acc289b6315f583031b1e3fae4cbe93f5c2e9cd9/web/lib/sitemap.test.ts#L1-L80) — 가짜 데이터로 경로 목록과 인코딩, 중복 제거를 검증한다.

이 PR이 기대는 기존 파일은 다음과 같다.

- [`web/lib/site-pages.ts` L48–L53](https://github.com/kirkim/kirkim.github.io/blob/acc289b6315f583031b1e3fae4cbe93f5c2e9cd9/web/lib/site-pages.ts#L48-L53) — `getSitePageLinks()`. 헤더 메뉴용 목록이다.
- [`web/lib/category-pages.ts` L63–L68](https://github.com/kirkim/kirkim.github.io/blob/acc289b6315f583031b1e3fae4cbe93f5c2e9cd9/web/lib/category-pages.ts#L63-L68) — `categoryTagParams()`. 태그 목록 정적 경로용 목록이다.
- [`web/lib/taxonomy.ts` L106–L118](https://github.com/kirkim/kirkim.github.io/blob/acc289b6315f583031b1e3fae4cbe93f5c2e9cd9/web/lib/taxonomy.ts#L106-L118) — 태그 목록 주소와 canonical 주소를 만드는 함수.
- [`web/lib/category-href.ts` L19–L26](https://github.com/kirkim/kirkim.github.io/blob/acc289b6315f583031b1e3fae4cbe93f5c2e9cd9/web/lib/category-href.ts#L19-L26) — 카테고리 목록의 canonical 주소.
- [`web/lib/post-url.ts` L14–L21](https://github.com/kirkim/kirkim.github.io/blob/acc289b6315f583031b1e3fae4cbe93f5c2e9cd9/web/lib/post-url.ts#L14-L21) — 글 주소를 정적 export 모양으로 바꾸는 `toExportHref`.

## 2. 핵심 코드 읽기

### 2.1 왜 목록을 같은 출처에서 가져오는가

이 PR의 핵심은 sitemap을 손으로 쓴 목록이 아니라 **이미 페이지를 만드는 데 쓰는 함수**에서 가져오게 한 것이다. 코드 주석이 그 이유를 적고 있다.

```ts
// web/app/sitemap.ts L12–L21
export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap({
    siteUrl: siteConfig.url,
    posts: getAllPosts(),
    categories: getCategories(),
    // 헤더 메뉴·정적 export와 같은 출처를 그대로 넘겨 목록이 따로 놀지 않게 한다
    sitePages: getSitePageLinks(),
    categoryTags: categoryTagParams(),
  });
}
```

출처가 어디에서 쓰이는지 확인하면 이유가 분명해진다.

| 목록 | sitemap이 쓰는 곳 | 다른 곳에서 쓰는 곳 |
|---|---|---|
| `getSitePageLinks()` | `app/sitemap.ts` L18 | `app/_components/SiteHeader.tsx` L19 (헤더 메뉴) |
| `categoryTagParams()` | `app/sitemap.ts` L19 | `app/category/[category]/[tag]/page.tsx` L22 (`generateStaticParams`) |

- 헤더 메뉴와 sitemap이 독립 페이지 목록을 같은 함수에서 가져오므로 페이지를 추가할 때 주소 목록을 두 군데에 적을 필요가 없다.
- 태그 목록 정적 경로도 같은 `categoryTagParams()`를 쓴다. 빌드가 만드는 태그 페이지 집합과 sitemap에 넣는 집합이 **같은 함수의 결과**라서 한쪽만 늘어나는 일이 없다.

### 2.2 파일 읽기와 주소 생성의 경계

```
app/sitemap.ts  ── getSitePageLinks(), categoryTagParams() ──┐   (fs를 읽는 쪽)
                                                             ▼
lib/sitemap.ts  sitemapPaths()  ──  루트 상대 경로 목록  ──  buildSitemap()  →  { url: 절대 주소 }
```

`lib/sitemap.ts`의 `SitemapInput`은 데이터를 **인자로** 받는다.

```ts
// web/lib/sitemap.ts L34–L43
export interface SitemapInput {
  /** 운영 절대 주소, 예: https://kirkim.github.io (끝 슬래시 유무 무관) */
  siteUrl: string;
  posts: readonly { slugPath: string }[];
  categories: readonly { name: string }[];
  /** 독립 페이지 링크. href는 이미 정적 export 모양(끝 슬래시 포함), 예: /about/ */
  sitePages: readonly { href: string }[];
  /** 글이 있는 카테고리·태그 조합(디코딩된 이름). 태그 목록 정적 경로와 같은 목록이어야 한다. */
  categoryTags: readonly { category: string; tag: string }[];
}
```

`lib/sitemap.ts`의 import는 `category-href`, `post-url`, `taxonomy`뿐이다. `node:fs`를 쓰는 `posts.ts`나 `category-pages.ts`는 import하지 않는다. 그래서 테스트는 가짜 배열만으로 돌아간다. 파일을 읽는 일은 메타데이터 라우트 쪽에 남겨 두었다.

### 2.3 경로 목록을 만드는 부분

```ts
// web/lib/sitemap.ts L50–L62
export function sitemapPaths(
  input: Omit<SitemapInput, "siteUrl">,
): string[] {
  const paths = [
    "/",
    ...input.sitePages.map((p) => p.href),
    ...input.categories.map((c) => categoryCanonicalPath(c.name, 1)),
    ...input.categoryTags.map((t) => categoryTagCanonicalPath(t.category, t.tag, 1)),
    ...input.posts.map((p) => toExportHref(`/posts/${p.slugPath}`)),
  ];
  return [...new Set(paths)];
}
```

- 순서는 홈, 독립 페이지, 카테고리, 태그, 글이다.
- `sitePages`는 이미 `/about/` 모양이라 `href`를 그대로 쓴다.
- 카테고리와 태그는 **canonical을 만드는 함수**를 거친다. 목록 주소를 손으로 이어 붙이지 않는다. 이렇게 해야 sitemap 주소와 페이지의 `<link rel="canonical">`이 같은 함수에서 나온다.
- `[...new Set(paths)]`는 중복을 지운다. 목록 출처가 여러 곳이라 같은 주소가 두 번 들어올 수 있기 때문이다. 테스트 `sitemapPaths: 중복을 제거한다`가 이 동작을 고정한다.

### 2.4 태그 주소와 인코딩

```ts
// web/lib/taxonomy.ts L106–L118
export function categoryTagHref(category: string, tag: string): string {
  return `${categoryPageHref(category)}/${encodeURIComponent(tag)}`;
}

export function categoryTagCanonicalPath(
  category: string,
  tag: string,
  page: number,
): string {
  return `${pageHref(page, categoryTagHref(category, tag))}/`;
}
```

- `encodeURIComponent(tag)`로 태그 세그먼트를 인코딩한 뒤 `/` 구분자로 카테고리 주소에 이어 붙인다. 태그 이름 안의 특수문자와 경로 구분자를 구분할 수 있다.
- 태그 목록 canonical 끝에 `/`를 붙이는 이유는 `trailingSlash: true`다. `next.config.ts` 6번째 줄에 있다.
- 테스트 기대값으로 인코딩을 확인할 수 있다. `web/lib/sitemap.test.ts`의 `c#d&e`는 `c%23d%26e`, `한글`은 `%ED%95%9C%EA%B8%80`이 된다. 카테고리 `a b`는 `a%20b`다.

태그 목록은 글이 있는 카테고리와 태그 조합만 등록한다. 카테고리가 다르면 태그 이름이 같아도 경로가 다르다. 독립 페이지는 메뉴 링크의 후행 슬래시가 붙은 주소를 사용한다.

## 3. 직접 확인하기

기존 171개 주소를 유지해 총 193개가 되었다. 모든 주소의 HTML 파일이 존재하고, 새로 추가한 22개와 기존 카테고리 5개의 canonical이 각 sitemap 주소와 일치했다. 로컬 테스트 57개, ESLint, TypeScript 검사, 정적 빌드와 GitHub Actions 빌드가 통과했다. [CI 실행](https://github.com/kirkim/kirkim.github.io/actions/runs/51896480210)

직접 확인하기 좋은 명령은 아래와 같다.

```bash
# 전체 개수와 종류별 개수
grep -o '<loc>[^<]*</loc>' web/out/sitemap.xml | wc -l
grep -cE '^<loc>https://kirkim.github.io/category/[^/]+/[^/]+/</loc>' web/out/sitemap.xml

# 특정 태그 페이지의 canonical이 sitemap 주소와 같은지
grep -o '<link[^>]*canonical[^>]*>' web/out/category/ios/swift/index.html
```

## 4. 리뷰할 때 의심할 지점

- **독립 페이지 목록과 실제 페이지가 짝이 맞는가.** `SITE_PAGE_SLUGS`에 있는 slug의 `content/pages/<slug>.md`가 없으면 빌드가 실패한다. 반대로 페이지 파일만 있고 목록에 없으면 메뉴와 sitemap 모두에서 빠진다. 새 독립 페이지를 추가할 때 두 곳을 함께 확인한다.
- **태그 목록에 빈 태그가 섞이지 않는가.** 글이 0편인 태그는 `buildCategoryTags`가 세지 않으므로 목록에 없다. `_featured_tags`에 정의만 있는 태그는 sitemap에도 정적 페이지에도 생기지 않는다. 확인 방법은 `categoryTagParams()` 결과와 `out/category/` 아래 디렉터리 목록을 비교하는 것이다.
- **`/search/`는 일부러 뺐다.** `sitemap.ts`에 없지만 `app/search/page.tsx` L22의 `alternates: { canonical: "/search/" }`는 그대로다. 검색 페이지는 질의를 입력해야 결과가 그려지는 도구이고, 고유 본문이 없다. 테스트 `archive·페이지네이션·구 .html·검색 경로를 만들지 않는다`가 이 제외를 고정한다.

## 5. 남은 문제와 다음 작업

운영 전환 준비에는 기존 Jekyll 태그 및 페이지네이션 주소의 리다이렉트 점검이 남아 있다.
