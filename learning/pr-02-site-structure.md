# PR #2 — 사이트 기본 구조: 헤더/푸터 · 카테고리 페이지 · 글 메타데이터

> 대상 PR [#2 사이트 기본 구조](https://github.com/kirkim/kirkim.github.io/pull/2) (base `feat/next-migration` ← head `feat/site-shell`, 고정 커밋 `4f48d37e815ede51c2f77055bd64d6436d14b712`)
> 이 PR은 `09953b8`(PR #1) 위에 쌓인다. PR #1의 개념(파일 라우팅, `map`/`key`, props, Markdown 파이프라인)은 [PR #1 문서](./pr-01-jekyll-to-next.md)를 먼저 읽는다.

## 0. 표기 규칙

- **[PR#2 도입]**: 이 PR에서 처음 나오는 것
- **[미리 도입]**: 이미 PR #1에 있던 것을 이 PR이 활용하는 것
- 모든 코드 링크는 고정 SHA `4f48d37`에 걸려 있다.

---

## 1. 한 줄 요약

모든 페이지가 공유하는 **헤더(사이트명 + 카테고리 메뉴)와 푸터**를 공통 레이아웃에 넣었다. 카테고리별 글 목록 페이지 `/category/[category]`를 추가했다. 글 상세 페이지에는 검색엔진과 SNS 미리보기가 읽는 **메타데이터(title, description, Open Graph)** 를 자동으로 만들어 넣었다.

---

## 2. 웹 기초: 이 PR에 필요한 개념

### 2-1. 공통 레이아웃: 여러 페이지가 같은 껍데기를 쓴다

HTML 페이지는 보통 이런 구조다.

```html
<html>
  <body>
    <header>…메뉴…</header>
    <main>…페이지 내용…</main>
    <footer>…저작권…</footer>
  </body>
</html>
```

`header`와 `footer`는 페이지마다 같다. 그래서 Next에서는 `app/layout.tsx` 한 곳에 넣고, Next가 현재 페이지의 렌더링 결과를 레이아웃의 `children` props로 전달한다.

```tsx
<body>
  <header>…</header>
  <div className="flex-1">{children}</div>   {/* 여기에 페이지 내용이 들어간다 */}
  <footer>…</footer>
</body>
```

- `children`은 props의 한 종류다. 레이아웃이 `children`을 받아 본문 위치에 끼워 넣는다. JSX에서 `<Parent>자식</Parent>` 로 쓰면 그 사이의 내용이 `children`이 된다.

### 2-2. 서버에서 파일 읽기: 서버 컴포넌트

Next의 기본 컴포넌트는 **서버 컴포넌트**다. 빌드할 때 서버(여기서는 빌드 머신)에서 실행된다.

- 서버 컴포넌트 안에서는 `fs`(파일 시스템)로 글 파일을 직접 읽을 수 있다.
- 브라우저는 이 저장소의 Node.js `fs`를 사용할 수 없다. 이 PR에서는 사이트를 만드는 환경에서 목록 데이터를 읽고 페이지의 HTML에 반영한다.

이 PR의 `layout.tsx`가 `getCategories()`를 호출하는 것이 이 방식이다.

### 2-3. 동적 라우트 `[category]`: URL 조각 하나를 받는 페이지

`app/category/[category]/page.tsx` 파일 하나가 아래 URL을 모두 담당한다.

- `/category/c`
- `/category/ios`
- `/category/javascript`

`params.category`에 `"c"`, `"ios"` 같은 값이 들어온다. PR #1의 `[...slug]`는 **여러 조각**(배열)을 받고, 이 PR의 `[category]`는 **한 조각**(문자열)을 받는다.

### 2-4. `generateStaticParams`: 빌드 때 미리 만들 목록

```ts
export function generateStaticParams() {
  return getCategories().map((c) => ({ category: c.name }));
}
```

- 반환값은 "이 값들로 페이지를 미리 만들어라" 목록이다.
- PR #2의 Next 실행 환경에서는 미리 생성되지 않은 경로로 요청이 들어올 수 있다. `/category/nope`를 요청하면 페이지 함수가 글을 찾지 못하고 `notFound()`를 호출한다.

### 2-5. 메타데이터와 SEO

브라우저 탭 제목은 HTML `<head>`의 `<title>`에서 온다. 검색 서비스는 제목과 메타 설명을 참고해 결과를 구성할 수 있다.

```html
<title>[C]구조체(struct)[2] - 패딩 · KirKim</title>
<meta name="description" content="c · 2021-02-23">
<meta property="og:title" content="[C]구조체(struct)[2] - 패딩">
```

- `<title>`: 탭 제목, 검색 결과 제목
- `<meta name="description">`: 검색 결과 요약에 활용할 수 있는 설명
- `og:*`(Open Graph): 카카오톡·슬랙·트위터 등에 링크를 붙였을 때 보이는 카드 정보

Next에서는 `generateMetadata()` 함수가 이 값을 돌려주고, Next가 `<head>`에 넣는다.

---

## 3. 이 PR에 들어간 코드 읽기

### 3-1. 파일 목록과 역할

| 파일 | 역할 | 상태 |
|---|---|---|
| `web/app/layout.tsx` | 헤더·푸터 추가, 카테고리 메뉴 생성 | [PR#2 도입: 헤더·푸터] |
| `web/app/category/[category]/page.tsx` | 카테고리 목록 페이지 | [PR#2 도입] |
| `web/app/posts/[...slug]/page.tsx` | `generateMetadata` 추가 | [PR#2 도입: 메타데이터] |
| `web/lib/posts.ts` | `getCategories()`, `getPostsByCategory()` 추가 | [PR#2 도입] |
| `getAllPosts()`, `getPostBySlug()` | 글 목록·단건 조회 | [미리 도입: PR #1] |
| `generateStaticParams()` (posts 페이지) | 165개 글 경로 | [미리 도입: PR #1] |

### 3-2. 헤더 메뉴: `app/layout.tsx`

[`categories` 준비 L23](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/app/layout.tsx#L23) · [헤더 L30–L48](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/app/layout.tsx#L30-L48) · [`children` L49](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/app/layout.tsx#L49) · [푸터 L51–L53](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/app/layout.tsx#L51-L53)

```tsx
export default function RootLayout({ children }: LayoutProps<"/">) {
  const categories = getCategories();                 // L23: 서버에서 실행, 카테고리 목록
  return (
    <html lang="ko" ...>
      <body className="min-h-full flex flex-col">
        <header className="border-b ...">            {/* L30 */}
          <div className="mx-auto flex ...">
            <Link href="/" className="text-lg font-bold">KirKim</Link>
            <nav className="flex flex-wrap ...">
              {categories.map((c) => (               // L36: 카테고리마다 링크 하나
                <Link key={c.name} href={`/category/${c.name}`}>
                  {c.name}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>     // L49
        <footer ...>© {new Date().getFullYear()} KirKim</footer>  // L51–L53
```

- 문법 한 줄씩
  - `const categories = getCategories();`: 함수 본문 안에서 값을 만든다. 레이아웃 함수가 렌더링될 때 서버에서 호출된다.
  - `categories.map((c) => ...)`: PR #1의 목록 패턴과 같다. 배열 → JSX 목록.
  - `key={c.name}`: 카테고리 이름은 유일하므로 key로 적합하다.
  - `` href={`/category/${c.name}`} ``: 템플릿 문자열로 URL을 만든다.
  - `{new Date().getFullYear()}`: 빌드 시점의 연도가 찍힌다. **정적 빌드에서는 빌드한 해의 연도로 고정된다**는 뜻이다. 다음 해에 다시 빌드해야 바뀐다.
- **입력 → 출력 예시**
  - `getCategories()` 출력(실제 데이터): `[{name:"c",count:46},{name:"42seoul",count:44},{name:"etc",count:26},{name:"javascript",count:25},{name:"ios",count:24}]`
  - 헤더 링크 HTML 일부: `<a href="/category/c">c</a>`, `<a href="/category/42seoul">42seoul</a>` …
  - 빌드 결과(실제 렌더 확인): `/` 응답의 HTML에서 `href="/category/42seoul"`, `/category/c`, `/category/etc`, `/category/ios`, `/category/javascript`가 나왔다.

#### 왜 카테고리를 자동으로 나열했나
- 커밋 본문과 구현 의도: 글과 카테고리가 늘어도 헤더 코드를 고칠 필요가 없다.
- 대가: 카테고리가 많아지면 메뉴가 길어진다. `flex-wrap`으로 줄바꿈하도록 했다.

### 3-3. 카테고리 페이지: `app/category/[category]/page.tsx`

[`generateStaticParams` L6–L8](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/app/category/%5Bcategory%5D/page.tsx#L6-L8) · [`generateMetadata` L10–L17](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/app/category/%5Bcategory%5D/page.tsx#L10-L17) · [`notFound` L26](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/app/category/%5Bcategory%5D/page.tsx#L26) · [목록 L36–L39](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/app/category/%5Bcategory%5D/page.tsx#L36-L39)

```tsx
export function generateStaticParams() {
  return getCategories().map((c) => ({ category: c.name }));   // 빌드 때 만들 5개
}

export async function generateMetadata({ params }) {
  const { category } = await params;
  return { title: `${category} · KirKim` };
}

export default async function CategoryPage({ params }) {
  const { category } = await params;
  const posts = getPostsByCategory(category);
  if (posts.length === 0) notFound();          // 글이 없으면 404
  return ( ... {posts.map((post) => (<li key={post.slugPath}> ... ))} ... );
}
```

- 문법 한 줄씩
  - 같은 파일에 함수 세 개가 있다. `generateStaticParams`(빌드 목록), `generateMetadata`(제목), 기본 export(화면). 이름은 Next가 정한 약속이다.
  - `const { category } = await params;`: PR #1과 같은 패턴. `params`가 Promise이므로 `await`한다.
  - `if (posts.length === 0) notFound();`: 빈 카테고리는 404로 보낸다. 이 검사가 **없는 카테고리 URL 안전장치**다.
- **입력 → 출력 예시 (실제 실행 결과)**
  - `GET /category/c` → **200**, `<title>c · KirKim</title>`, 본문에 글 46개
  - `GET /category/nope` → **404**
- 빌드 확인: 빌드 로그에 `/category/c`, `/category/42seoul`, `/category/etc` 와 `[+2 more paths]`가 나와 5개 카테고리가 모두 정적으로 만들어졌다.

### 3-4. 글 상세의 메타데이터: `app/posts/[...slug]/page.tsx`

[`generateMetadata` L11–L24](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/app/posts/%5B...slug%5D/page.tsx#L11-L24)

```tsx
export async function generateMetadata({ params }: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};
  const description = post.subtitle || `${post.category} · ${post.date}`;
  return {
    title: `${post.title} · KirKim`,
    description,
    openGraph: { title: post.title, description, type: "article" },
  };
}
```

- 문법 한 줄씩
  - `Promise<Metadata>`: 타입. `Metadata`는 `next`가 주는 타입이다. 반환 객체의 키가 `<head>` 태그로 바뀐다.
  - `post.subtitle || ...`: `||`는 왼쪽이 빈 문자열이면 오른쪽을 쓴다. 부제가 없으면 `카테고리 · 날짜`를 설명으로 쓴다.
  - `openGraph: {...}`: 중첩 객체. SNS 카드용 값이다.
- **입력 → 출력 예시 (실제 `curl` 결과)**
  - 입력: `GET /posts/c/etc/struct2` (부제 없음)
  - 출력 `<title>`: `[C]구조체(struct)[2] - 패딩 · KirKim`
  - 출력 `<meta name="description">`: `c · 2021-02-23`
  - 출력 `og:title`: `[C]구조체(struct)[2] - 패딩` (사이트 이름 없이 글 제목만)
- **왜 설명을 자동으로 만드나**: 165개 글에 손으로 설명을 쓰지 않아도 기본 설명이 생긴다. 그 대신 설명이 짧고 평범하다. 좋은 설명을 원하면 front matter의 `subtitle`을 채워야 한다.

### 3-5. 데이터 함수: `lib/posts.ts`

[`getCategories` L100–L108](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/lib/posts.ts#L100-L108) · [`getPostsByCategory` L110–L112](https://github.com/kirkim/kirkim.github.io/blob/4f48d37e815ede51c2f77055bd64d6436d14b712/web/lib/posts.ts#L110-L112)

```ts
export function getCategories(): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of getAllPosts()) {
    counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function getPostsByCategory(category: string): Post[] {
  return getAllPosts().filter((p) => p.category === category);
}
```

- 문법 한 줄씩
  - `new Map<string, number>()`: 키-값 저장소. 여기서는 "카테고리 이름 → 글 수".
  - `for (const p of ...)`: 배열을 하나씩 순회.
  - `counts.get(k) ?? 0`: 아직 없으면 0.
  - `[...counts.entries()]`: Map을 배열로 펼친다.
  - `.sort((a, b) => b.count - a.count)`: 글 수 **내림차순**. 음수면 `a`가 앞에 온다.
  - `.filter((p) => p.category === category)`: 조건이 참인 항목만 남긴다.
- **입력 → 출력 예시**
  - `getPostsByCategory("c")` → 46개 `Post` 객체 배열
  - `getPostsByCategory("nope")` → `[]` → 페이지에서 `notFound()`

### 3-6. 레이아웃이 `getCategories()`를 부르는 것과 `generateStaticParams`의 관계

- 두 곳이 같은 함수를 쓴다. 한쪽은 **메뉴 데이터**, 다른 한쪽은 **빌드할 경로 목록**이다.
- 같은 데이터를 두 번 계산하지만, `getAllPosts()`가 결과를 `cache`에 담아 두므로 같은 실행 환경에서 해당 모듈 인스턴스를 재사용하는 호출은 목록용 파일을 다시 읽지 않는다. 별도 빌드 워커는 독립된 캐시를 가질 수 있다.

---

## 4. 이 PR에서 한 선택과 이유

- **헤더 메뉴를 자동 생성**: 카테고리가 늘어나도 헤더 코드를 고칠 필요가 없다.
- **메타데이터를 글 데이터에서 자동 생성**: 165개 글을 손으로 설정하지 않아도 기본 SEO 값이 생긴다.
- **빈 카테고리는 404**: 잘못된 URL이 빈 페이지로 보이지 않게 한다.
- **디자인은 최소**: 구조를 먼저 고정하고 꾸미기는 나중에 한다.

---

## 5. 빌드와 브라우저: 언제 무엇이 실행되나

| 코드 | 실행 위치 | 시점 | 결과 |
|---|---|---|---|
| `layout.tsx`의 `getCategories()` | 서버 | 빌드 | 모든 페이지 HTML의 헤더에 메뉴가 찍힌다 |
| `generateStaticParams` (카테고리) | 서버 | 빌드 | 카테고리 5개 HTML 생성 |
| `generateMetadata` (글) | 서버 | 빌드 | 글마다 `<title>`, `<meta>`, `og:*` 생성 |
| `<Link>` 클릭 | 브라우저 | 사용자가 클릭할 때 | 페이지 이동을 Next가 처리 |

- 브라우저는 메뉴 목록을 계산하지 않는다. 이미 HTML에 들어 있는 링크를 보여 줄 뿐이다.
- 검색엔진과 링크 미리보기 서비스는 별도로 페이지를 가져와 메타 태그를 읽을 수 있다. `curl`로 원본 HTML에 원하는 제목과 설명이 있는지 확인한다.

---

## 6. 코드 따라 읽는 순서

1. `web/lib/posts.ts` L100–L112 — 카테고리 목록과 필터 함수.
2. `web/app/layout.tsx` L23, L30–L53 — 메뉴가 `categories.map`으로 만들어지는 과정, `children` 위치.
3. `web/app/category/[category]/page.tsx` — `generateStaticParams`(L6)와 `notFound`(L26).
4. `web/app/posts/[...slug]/page.tsx` L11–L24 — 글 제목과 설명이 `<head>`로 가는 과정.

---

## 7. 확인 방법

```bash
git worktree add --detach ../kirkim-pr-02 4f48d37
cd ../kirkim-pr-02/web
npm ci --legacy-peer-deps
npm run build
npx next start -p 3000
```

다른 터미널에서:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/category/c       # 200
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/category/nope    # 404
curl -s http://localhost:3000/posts/c/etc/struct2 | grep -o '<title>[^<]*</title>'
# <title>[C]구조체(struct)[2] - 패딩 · KirKim</title>
```

확인 포인트:
- 헤더의 카테고리 링크 5개가 실제 카테고리 페이지로 가는가.
- 글 상세의 `<title>`이 글 제목으로 바뀌었는가.
- 없는 카테고리가 404인가.

(이 문서 작성 중 `4f48d37`에서 `npm run build` 성공, 위 세 요청의 결과(200, 404, 제목)를 실제로 확인했다.)

---

## 8. 리뷰 시 볼 것

- 헤더 링크가 실제 카테고리 페이지로 가는가?
- 글 상세의 `<title>`과 `og:title`이 글 제목인가?
- 없는 카테고리가 404로 처리되는가?
- 푸터 연도가 빌드 시점 값이라는 점이 PR 설명에 있는가? (현재는 코드 동작으로만 보인다)

## 9. 공식 문서

- 상위 레이아웃의 `children`에 페이지가 들어가는 규칙을 확인한다. [Next.js Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages)
- Next.js의 메타데이터 반환값을 확인한다. [Next.js generateMetadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)
