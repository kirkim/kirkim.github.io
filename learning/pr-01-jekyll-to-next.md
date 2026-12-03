# PR #1 — Jekyll → Next.js 마이그레이션: 콘텐츠 이식 + 렌더 파이프라인

> 대상 PR [#1 Jekyll → Next.js 마이그레이션](https://github.com/kirkim/kirkim.github.io/pull/1) (base `master` ← head `feat/next-migration`, 고정 커밋 `09953b8`)
> 이 문서는 **웹 기초(HTML · JavaScript · TypeScript · JSX · React 컴포넌트 · Next.js 파일 라우팅 · Markdown 처리)** 를 처음 보는 독자를 위해 쓰였다.

## 0. 코드 링크 읽는 법

- **고정 SHA 링크**: 모든 코드 링크는 브랜치 이름이 아니라 커밋 SHA(`09953b8629ba67f5eec4b0560141753d712b3b59`)에 고정했다. 브랜치는 나중에 바뀌지만 SHA는 바뀌지 않는다.
- **이 PR이 "이미 도입한" 것**과 **이 PR에서 "처음 쓰는" 것**은 본문에서 `[PR#1 도입]`, `[미리 도입]` 같은 표시로 구분한다.
  - 예: `getRedirects()`는 PR #1에 이미 들어 있지만, 실제로 쓰이는 곳은 PR #3이다. → `[미리 도입: PR #3에서 사용]`
- 코드 조각은 실제 파일에서 가져왔다. 줄 번호는 `09953b8` 기준이다.

---

## 1. 한 줄 요약

블로그 글 165개(Markdown)를 **Jekyll(Ruby 기반 정적 사이트 생성기)** 에서 **Next.js(React 기반)** 로 옮기는 첫 단계다. 글 목록 페이지, 글 상세 페이지, 그리고 "Markdown 파일 → HTML" 변환 파이프라인을 만들었다. 디자인은 아직 최소다.

---

## 2. 웹 기초: 이 PR의 코드를 읽기 전에

### 2-1. HTML: 브라우저가 받는 최종 결과물

브라우저 주소창에 URL을 입력하면 브라우저가 그 주소로 HTTP 요청을 보낸다. 서버가 상태 코드(예: 성공 `200`, 찾을 수 없음 `404`)와 응답 본문을 돌려준다. 브라우저는 HTML 응답에서 태그의 구조를 읽고 CSS로 모양을 입힌다. JavaScript는 화면이나 이동 동작을 제어할 수 있다. URL의 `/posts/c/etc/struct2` 부분이 경로다. 아래 HTML에서 링크를 클릭하면 이 경로의 페이지로 이동한다.

```html
<ul>
  <li><a href="/posts/c/etc/struct2">구조체 패딩</a></li>
</ul>
```

- `<ul>`(순서 없는 목록), `<li>`(항목), `<a href="...">`(링크)는 **태그**다. 여는 태그와 닫는 태그로 감싼다.
- `href`는 **속성(attribute)** 이다. 링크의 목적지 주소다.
- 홈에서는 HTML 링크로 글을 선택하고 상세 페이지에서는 글 내용을 HTML로 읽을 수 있다.

### 2-2. JavaScript: 화면을 바꾸는 코드

```js
const title = "구조체 패딩";
const url = "/posts/" + "c/etc/struct2";
```

- `const`: 그 이름에 다른 값을 다시 대입할 수 없다. `let`은 재대입할 수 있다. `const`로 선언한 배열이나 객체의 내용은 변경할 수 있다.
- `"..." + "..."`: 문자열을 이어 붙인다.
- 템플릿 문자열(백틱 `` ` ``)은 `${}` 안에 값을 넣는다. 이 PR에서 자주 나온다.

```js
const slugPath = "c/etc/struct2";
const url = `/posts/${slugPath}`; // → "/posts/c/etc/struct2"
```

- **화살표 함수**: `(x) => x * 2` 는 `function (x) { return x * 2; }` 와 같다.
- `async` 함수는 Promise를 반환한다. 이 PR의 `await renderMarkdown(...)`은 변환 결과가 준비되면 결과 문자열을 꺼낸다. 같은 줄 안의 `getPostBody(post)`는 동기적으로 파일을 먼저 읽는다.

### 2-3. TypeScript: JavaScript에 "타입" 표시를 붙인 것

```ts
function getTitle(title: string): string {
  return title.trim();
}
```

- `title: string` 은 "이 값은 문자열이어야 한다"는 표시다. 실행 전에 빌드가 잘못된 타입을 잡아낸다.
- `Promise<string>` 은 "나중에 문자열이 나올 약속"이다. `async` 함수의 반환 타입으로 쓴다.
- `.ts` 파일은 순수 TypeScript, `.tsx` 파일은 **JSX를 포함한 TypeScript** 다.

### 2-4. JSX: JavaScript 안에 HTML처럼 쓰는 문법

`.tsx` 파일에서는 이런 코드가 나온다.

```tsx
const element = <h1 className="text-4xl">KirKim</h1>;
```

이 한 줄은 브라우저의 HTML이 아니라 **JavaScript 객체를 만드는 문법**이다. 빌드 과정에서 `React.createElement(...)` 같은 호출로 바뀐다.

| HTML | JSX | 이유 |
|---|---|---|
| `class="..."` | `className="..."` | React가 DOM의 속성 이름을 따른다. 이 프로젝트에서는 Tailwind CSS 클래스가 여기에 들어간다 |
| `for="..."` | `htmlFor="..."` | React의 속성 이름을 사용한다 |
| `<br>` | `<br />` | JSX는 모든 태그를 닫아야 한다 |

### 2-5. 중괄호 `{}`: JSX에서 "여기부터는 JavaScript"

```tsx
<p>글 {posts.length}개</p>
```

- 중괄호 안은 **JavaScript 표현식**이다. 여기서는 `posts.length`(숫자)가 화면에 찍힌다.
- 중괄호 안에 문자열 그대로 쓰면 HTML 텍스트가 아니라 JS 값으로 취급된다.

중괄호가 두 겹 나오는 경우도 있다.

```tsx
<div dangerouslySetInnerHTML={{ __html: html }} />
```

- 바깥 `{ }` : JSX 속성 값이 JavaScript라는 뜻
- 안쪽 `{ __html: html }` : **객체 리터럴**이다. 키가 `__html`, 값이 변수 `html`인 객체를 만든다.

### 2-6. 함수 컴포넌트와 props

React에서 화면의 한 덩어리는 **함수**다. 이름은 대문자로 시작하고, 값을 반환하면 JSX가 화면이 된다.

```tsx
export default function Home() {
  return <h1>KirKim</h1>;
}
```

- `export default`: 이 파일의 대표 값으로 내보낸다. Next.js는 `page.tsx`의 기본 export를 화면으로 쓴다.
- **props(속성값)**: 부모가 자식에게 넘기는 입력이다.

```tsx
function PostTitle({ title }: { title: string }) {
  return <h2>{title}</h2>;
}
// 사용: <PostTitle title="구조체 패딩" />
```

- `{ title }` 은 **구조 분해**다. `props.title`을 `title`이라는 이름으로 꺼낸다.
- `: { title: string }` 은 props의 타입이다.

### 2-7. `map`과 `key`: 목록을 화면으로

```tsx
{posts.map((post) => (
  <li key={post.slugPath}>{post.title}</li>
))}
```

- `posts.map(...)`: 배열의 각 요소를 JSX로 바꿔 **새 배열**을 만든다. React는 이 배열을 줄줄이 그린다.
- `key`: React가 항목을 구분하는 이름표다. **같은 목록 안에서 겹치면 안 된다.**
  - 이 PR은 `key={post.slugPath}` 를 쓴다. `slugPath`는 URL이라 글마다 유일하다.
  - `key={index}`(배열 순서)는 목록이 바뀔 때 화면이 어긋날 수 있어 피한다.
- `(post) => (<li>…</li>)`: 바깥 `( )`는 "여러 줄 JSX를 하나의 값으로 반환"하려는 괄호다.

### 2-8. `?`와 `:`로 조건에 맞는 JSX 고르기

```tsx
{post.subtitle ? <p>{post.subtitle}</p> : null}
```

- `조건 ? 참일때 : 거짓일때` (삼항 연산자). 여기서는 부제가 있을 때만 `<p>`를 그린다.
- `null`을 반환하면 React는 아무것도 그리지 않는다.

### 2-9. Next.js 파일 라우팅: 폴더가 곧 URL

Next.js App Router에서는 `app/` 아래의 **폴더 구조가 URL**이 된다.

| 파일 경로 (`web/app/` 기준) | 만들어지는 URL |
|---|---|
| `page.tsx` | `/` |
| `posts/[...slug]/page.tsx` | `/posts/` 아래의 모든 경로 |

- `[...slug]`는 **catch-all 동적 세그먼트**다. 뒤에 오는 모든 조각을 배열로 받는다.
  - 입력 URL: `/posts/c/etc/struct2`
  - `params.slug` 출력: `["c", "etc", "struct2"]`
- 대괄호 `[]`가 "값을 넣는 자리"라는 뜻이다. 파일 이름에 대괄호가 들어가는 것이 정상이다.

### 2-10. Markdown → HTML: 이 PR이 해결하는 핵심 문제

블로그 원문은 `.md` 파일이다. 브라우저는 Markdown을 이해하지 못하므로 **HTML로 바꿔야** 한다. 이 변환 과정을 "파이프라인"이라고 부른다.

단계는 다음과 같다.

1. **Markdown 텍스트** → 문법 트리(parse)
2. 트리 → **HTML 트리**(transform)
3. HTML 트리 → **HTML 문자열**(stringify)

이 PR의 `lib/markdown.ts` 는 `unified`라는 도구에 이 단계들을 차례로 연결한다. 3-6에서 실제 입출력을 본다.

---

## 3. 이 PR에 들어간 코드 읽기

### 3-1. 파일 목록과 역할

| 파일 | 역할 | 상태 |
|---|---|---|
| `web/content/posts/**/*.md` | 글 165개 (Jekyll에서 이식) | [PR#1 도입] |
| `web/lib/posts.ts` | 파일 목록 읽기, front matter 파싱, slug 계산 | [PR#1 도입] |
| `web/lib/markdown.ts` | Markdown → HTML 변환 | [PR#1 도입] |
| `web/app/layout.tsx` | 모든 페이지의 껍데기 | [PR#1 도입] |
| `web/app/page.tsx` | 홈(`/`) 글 목록 | [PR#1 도입] |
| `web/app/posts/[...slug]/page.tsx` | 글 상세 페이지 | [PR#1 도입] |
| `web/next.config.ts` | Next 설정 | [PR#1 도입] |
| `web/public/assets/img` | 루트 `assets/img`로 가는 **심링크** | [PR#1 도입] |
| `getRedirects()` (`lib/posts.ts`) | 구 URL → 새 URL 목록 | [미리 도입: PR #3에서 사용] |
| `oldPath` 필드 (`lib/posts.ts`) | 구 Jekyll 주소 | [미리 도입: PR #3에서 사용] |

### 3-2. 홈 페이지: `app/page.tsx`

[`web/app/page.tsx` L4–L17 @ 09953b8](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/app/page.tsx#L4-L17)

```tsx
export default function Home() {          // L4: 기본 export 함수 컴포넌트
  const posts = getAllPosts();            // L5: 글 목록 가져오기 (서버에서 실행)
  ...
        {posts.map((post) => (            // L15: 배열 → JSX 목록
          <li key={post.slugPath}         // L16: 고유한 key
              className="py-4">
            <Link href={`/posts/${post.slugPath}`}>   // L17: 템플릿 문자열로 URL 생성
```

- 문법 한 줄씩
  - `export default function Home()`: 이 파일의 화면 함수. 이름 `Home`은 대문자로 시작한다.
  - `const posts = getAllPosts();`: 글 165개 정보 배열을 받는다.
  - `posts.map((post) => ...)`: 글마다 `<li>` 하나를 만든다.
  - `` `/posts/${post.slugPath}` ``: 템플릿 문자열. 글 `c/etc/struct2`면 `/posts/c/etc/struct2`.
- **입력 → 출력 예시**
  - 입력 배열의 한 항목: ` { slugPath: "c/etc/struct2", title: "[C]구조체(struct)[2] - 패딩", category: "c", date: "2021-02-23" }`
  - 출력(HTML 일부): `<a href="/posts/c/etc/struct2">` 안에 `c`, `2021-02-23`, 제목이 들어간 `<li>`

#### 왜 `<Link>`를 썼나
- `next/link`의 `Link`는 HTML의 `<a href="…">`로 렌더링된다. Next.js가 관리하는 내부 이동에서는 전체 문서를 새로 로드하는 대신 필요한 경로 데이터를 가져오고 화면을 갱신할 수 있다.

### 3-3. 공통 껍데기: `app/layout.tsx`

[`web/app/layout.tsx` L20–L29 @ 09953b8](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/app/layout.tsx#L20-L29)

```tsx
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${geistSans.variable} ...`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
```

- 문법 한 줄씩
  - `{ children }: LayoutProps<"/">`: props를 구조 분해해 `children`만 꺼낸다. `children`은 "이 레이아웃 안에 들어갈 페이지 내용"이다.
  - `LayoutProps<"/">`: 타입. Next가 생성하는 타입이며, `"/"`는 이 레이아웃이 루트에 있다는 뜻이다.
  - `{children}`(L26): 홈이든 글 상세든 **그 페이지의 내용이 여기 들어간다.**
- 빌드·렌더 시점: 이 함수는 정적 생성되는 경로에서는 프로덕션 빌드 중 실행되어 페이지 HTML에 반영된다. 브라우저는 완성된 HTML을 받는다.
- `lang="ko"`: 검색엔진과 스크린 리더가 한국어 페이지임을 알게 한다.

#### PR #1 후속 변경에서 사이트 문구를 한 파일에 모으기

위 예제(`09953b8` 기준)는 `"KirKim"`, `"개발 공부 블로그"`, `"ko"`를 레이아웃 파일에 직접 적었다. 후속 커밋 [`3b1747b`](https://github.com/kirkim/kirkim.github.io/commit/3b1747b30f0306c7a1db2accf629529b0b2b7c46)은 이 값들을 `web/lib/site-config.ts`로 옮기고, 레이아웃은 그 값을 읽도록 바꿨다. 원래 Jekyll의 `_config.yml`에서 `title`과 `description`을 한 곳에 두던 방식에 맞춘 것이다. 여러 화면이 같은 이름을 쓸 때 한 파일만 고치면 된다.

[`web/lib/site-config.ts` L5–L18 @ 3b1747b](https://github.com/kirkim/kirkim.github.io/blob/3b1747b30f0306c7a1db2accf629529b0b2b7c46/web/lib/site-config.ts#L5-L18) · [`web/app/layout.tsx` L16–L24 @ 3b1747b](https://github.com/kirkim/kirkim.github.io/blob/3b1747b30f0306c7a1db2accf629529b0b2b7c46/web/app/layout.tsx#L16-L24)

```ts
export const siteConfig = {        // L14
  title: "KirKim",
  description: "개발 공부 블로그",
  lang: "ko",
} as const satisfies SiteConfig;   // L18
```

```tsx
export const metadata: Metadata = {
  title: siteConfig.title,           // L17
  description: siteConfig.description, // L18
};
...
<html lang={siteConfig.lang}>        // L24
```

- `export interface SiteConfig { … }`: 설정 객체가 가져야 할 **모양**을 정한 규칙이다. 키는 `title`, `description`, `lang` 세 개이고 모두 문자열이다. 실행되는 값은 없고 타입 검사에만 쓰인다.
- `as const`: TypeScript가 객체의 값을 **정확한 리터럴 타입**으로 읽게 한다. 이 표시가 없으면 `title`의 타입은 그냥 `string`이다. 있으면 `"KirKim"` 글자 그대로의 타입이 되고, 타입 검사에서 속성도 읽기 전용으로 취급한다. 실수로 `siteConfig.title = "…"`을 쓰면 빌드에서 잡힌다.
- `satisfies SiteConfig`: "이 객체가 `SiteConfig` 규칙을 지키는지만 검사하라"는 뜻이다. `: SiteConfig`처럼 타입을 덮어쓰지 않으므로 `as const`로 얻은 정확한 값 정보가 남는다. 키를 빠뜨리거나 `titel`처럼 오타를 내면 빌드 단계에서 알려 준다.
- 정리하면 `as const satisfies SiteConfig`는 "값은 정확하게, 모양은 규칙대로" 두는 조합이다.

**출력 보존**: 이 변경은 화면 결과를 바꾸지 않는다. 커밋 diff에서 옮기기 전 값(`"KirKim"`, `"개발 공부 블로그"`, `"ko"`)과 옮긴 뒤 값이 같다. `<html>`의 `className`과 `<body>` 구조도 그대로다. Next.js는 `metadata`를 읽어 `<title>`과 `<meta name="description">`을 만들므로, 이 두 값도 이전과 같은 문자열로 출력된다. 빌드된 홈과 글 상세 HTML에서 제목, 설명, 문서 언어가 기존 값과 일치하는 것을 확인했다.

### 3-4. 글 상세 페이지: `app/posts/[...slug]/page.tsx`

[`generateStaticParams` L6–L8](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/app/posts/%5B...slug%5D/page.tsx#L6-L8) · [화면 함수 L10–L19](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/app/posts/%5B...slug%5D/page.tsx#L10-L19) · [HTML 주입 L36–L38](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/app/posts/%5B...slug%5D/page.tsx#L36-L38)

```tsx
export function generateStaticParams() {                       // L6
  return getAllPosts().map((p) => ({ slug: p.slug }));         // L7
}

export default async function PostPage({ params }: {           // L10
  params: Promise<{ slug: string[] }>;                          // L13
}) {
  const { slug } = await params;                               // L15
  const post = getPostBySlug(slug);
  if (!post) notFound();                                       // L17
  const html = await renderMarkdown(getPostBody(post));        // L19
  ...
      <div className="post-content"
        dangerouslySetInnerHTML={{ __html: html }} />          // L37
```

- 문법 한 줄씩
  - `generateStaticParams()`: Next에게 "빌드 때 미리 만들 slug 목록"을 알려준다. 165개 객체를 반환한다.
  - `async function PostPage`: `await`을 쓰므로 `async`다.
  - `params: Promise<{ slug: string[] }>`: URL 조각을 담은 객체가 **Promise**로 들어온다. 그래서 `await params`로 꺼낸다.
  - `if (!post) notFound();`: 글이 없으면 404 페이지로 보낸다.
  - `dangerouslySetInnerHTML`: React는 보통 문자열을 텍스트로 안전하게 출력한다. 이 속성은 **HTML 문자열을 그대로 넣는다**. 이름의 "dangerously"는 이 때문이다.
- **입력 → 출력 예시**
  - URL `/posts/c/etc/struct2` → `params.slug = ["c","etc","struct2"]`
  - `getPostBySlug(["c","etc","struct2"])` → 글 객체. 제목 `[C]구조체(struct)[2] - 패딩`.
  - 없는 URL `/posts/nope/x` → `notFound()` → 404.
- **왜 `dangerouslySetInnerHTML`을 쓰나**: 옛 글은 Markdown 안에 `<img>`, `<a target=...>` 같은 **생 HTML**이 섞여 있다. 이 HTML을 그대로 통과시키려면 HTML 문자열로 넣어야 한다. 이 구현은 저장소에서 관리하는 기존 글을 입력으로 삼는다. 변환 과정은 HTML 정화 단계가 없으므로, 신뢰할 수 없는 입력을 받게 되면 허용할 태그와 속성을 정하고 정화하는 처리가 필요하다.
- 빌드 시점: `generateStaticParams`가 165개 slug를 주면 Next는 **빌드 중에 165개 HTML 파일**을 만든다. PR #1에서는 Next.js가 준비한 페이지를 제공한다. GitHub Pages에 올릴 독립적인 `out/` 디렉터리는 PR #3에서 추가한다.

### 3-5. 글 파일 읽기: `lib/posts.ts`

[`FILENAME_RE` L23](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/lib/posts.ts#L23) · [`getAllPosts` L49–L67](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/lib/posts.ts#L49-L67) · [`getRedirects` L92–L97](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/lib/posts.ts#L92-L97)

```ts
const FILENAME_RE = /^(\d{4})-(\d{2})-(\d{2})-(.+)\.md$/;      // L23
...
const [, y, mm, dd, titlePart] = m;                              // L58
const { data } = matter(fs.readFileSync(filePath, "utf8"));     // L60
const category = firstCategory(data.categories, dirSegs[0] ?? "etc"); // L62
const slug = [...dirSegs, titlePart];                           // L63
```

- 문법 한 줄씩
  - `/^(\d{4})-.../`: **정규표현식**. 파일명 `2021-02-23-struct2.md`에서 년·월·일·제목을 뽑는다.
  - `const [, y, mm, dd, titlePart] = m;`: 배열 구조 분해. 첫 칸(전체 일치)은 건너뛴다.
  - `matter(...)`: `gray-matter` 라이브러리. 파일 맨 위의 `--- ... ---` 블록(front matter)을 `data` 객체로 떼어낸다.
  - `??`: 왼쪽이 `null`/`undefined`일 때만 오른쪽 값을 쓴다.
  - `[...dirSegs, titlePart]`: 배열 펼치기(spread) 후 마지막에 항목 추가.
- **입력 → 출력 예시**
  - 입력 파일: `web/content/posts/c/etc/2021-02-23-struct2.md`
  - front matter 일부: `title: "[C]구조체(struct)[2] - 패딩"`, `categories: c`, `date: 2021-02-23 02:45:51 +0900`
  - 출력 `slug`: `["c","etc","struct2"]`, `slugPath`: `"c/etc/struct2"`, `category`: `"c"`
  - 주의: **URL은 폴더 경로(`c/etc`)로 만들고, 카테고리는 front matter(`c`)에서 읽는다.** 둘이 같을 때가 많지만 항상 같지는 않다.
- `oldPath` (L73 부근 정의): 구 Jekyll 주소 `/c/2021/02/23/struct2.html`을 만든다. 이 PR에서는 파일명 날짜를 그대로 쓴다. 이 계산이 틀렸다는 사실과 수정은 PR #3 문서에서 다룬다.
- `getRedirects()`: 165개 `{source, destination}` 목록을 돌려준다. **PR #1에서는 아직 아무도 쓰지 않는다.** [미리 도입: PR #3에서 사용]

### 3-6. Markdown 변환: `lib/markdown.ts`

[`renderMarkdown` L17–L28](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/lib/markdown.ts#L17-L28)

```ts
export async function renderMarkdown(raw: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)                              // Markdown 문법 해석
    .use(remarkGfm)                                // 표, 취소선, 자동 링크
    .use(remarkRehype, { allowDangerousHtml: true }) // Markdown 트리 → HTML 트리
    .use(rehypeRaw)                                // 본문 생 HTML 통과
    .use(rehypeSlug)                               // h2 등에 id 부여
    .use(rehypeHighlight, { detect: true, ignoreMissing: true }) // 코드 색칠
    .use(rehypeStringify, { allowDangerousHtml: true })          // HTML 문자열로
    .process(raw);
  return String(file);
}
```

- 문법 한 줄씩
  - `unified().use(...).use(...)`: **메서드 체이닝**. 각 `.use`가 파이프라인에 단계를 하나 추가한다. 위에서 아래로 실행된다.
  - `remark*`: Markdown 쪽 단계, `rehype*`: HTML 쪽 단계. remark로 시작해 `remarkRehype`에서 HTML 쪽으로 넘어간다.
  - `{ allowDangerousHtml: true }`: Markdown 안의 생 HTML을 버리지 않겠다는 옵션.
  - `String(file)`: 결과 객체를 문자열로 바꾼다.

**실제 실행 결과** (이 PR 코드를 그대로 돌려 본 값)

| 입력 (Markdown) | 출력 (HTML) |
|---|---|
| `* 이번 포스트는 **구조체의 패딩**에 관한 내용입니다.` | `<ul>\n<li>이번 포스트는 <strong>구조체의 패딩</strong>에 관한 내용입니다.</li>\n</ul>` |
| `<a href="https://pikuma.com/" target="blank">PIKUMA</a>` | `<p><a href="https://pikuma.com/" target="blank">PIKUMA</a></p>` |
| `## 제목` + 표 + 코드블록 ` ```c ` | `<h2 id="제목">제목</h2>` + `<table>` + `<pre><code class="hljs language-c">…</code></pre>` |

- 두 번째 줄이 핵심이다. `rehypeRaw`가 없으면 `<a>`가 글자로 보이거나 사라질 수 있다. 옛 글이 이 방식에 의존한다.
- 세 번째 줄에서 `id="제목"`은 `rehypeSlug`, `hljs` 클래스는 `rehypeHighlight`가 붙인 것이다.

#### 왜 MDX가 아니라 remark/rehype인가
- 코드 주석(L8–L13)의 설명: 옛 글은 "마크다운 + 생 HTML 혼용"이라 MDX를 쓰지 않았다.
- 일반론: MDX는 본문을 JSX로 해석하므로 문법이 엄격하다. `<img ...>`를 닫지 않거나 `<br>`를 그대로 두면 빌드가 깨진다. 옛 글 165개를 고치지 않고 옮기려면 관대한 파이프라인이 낫다.

### 3-7. 설정: `next.config.ts`

[`turbopack` L4–L9](https://github.com/kirkim/kirkim.github.io/blob/09953b8629ba67f5eec4b0560141753d712b3b59/web/next.config.ts#L4-L9)

```ts
turbopack: {
  root: import.meta.dirname,   // 프로젝트 루트를 이 폴더로 고정
  ...
```

- `root`: 상위 폴더(Jekyll 쪽)에 `package-lock.json`이 있어 Next가 **잘못된 루트**를 잡는 것을 막는다.
- `import.meta.dirname`: 현재 파일이 있는 폴더 경로. ESM 문법의 한 부분이다.

### 3-8. 심링크: `web/public/assets/img`

- `git ls-tree`로 확인하면 이 경로는 일반 파일이 아니라 **링크 파일**(모드 `120000`)이다. 내용은 `../../../assets/img`, 즉 저장소 루트의 `assets/img`를 가리킨다.
- 이유: 이미지 폴더를 복사하면 git 저장소가 두 배로 커진다. 대신 링크로 한 번만 저장한다.
- 주의: 빌드 결과물(`out/`)에 링크가 남으면 배포가 깨질 수 있다. PR #3에서 이를 검사하는 단계가 추가된다.

---

## 4. 이 PR에서 한 선택과 이유

- **`web/` 하위에 새 앱을 만들고 Jekyll을 지우지 않음.** 라이브 블로그(`master`)는 그대로 두고 나란히 옮긴다. 기존 사이트와 새 앱을 단계적으로 검증할 수 있다.
- **MDX 대신 remark/rehype.** 옛 글의 생 HTML을 그대로 살리기 위해서다.
- **Next의 `generateStaticParams`로 빌드 시 HTML 생성.** 글 목록을 빌드에서 알 수 있어 상세 페이지를 미리 렌더링한다. 정적 파일만으로 호스팅하는 설정은 PR #3에서 추가한다.
- **이미지 심링크.** 중복 저장 방지.

---

## 5. 빌드와 브라우저: 언제 무엇이 실행되나

| 실행 위치 | 시점 | 이 PR에서 하는 일 |
|---|---|---|
| 서버(빌드 머신) | `npm run build` | `getAllPosts()` 읽기, `renderMarkdown()` 변환, 165개 HTML 생성 |
| 브라우저 | 페이지 열 때 | 이미 완성된 HTML을 받아 그림 |
| 개발 서버 | `npm run dev` | 개발 서버에서 해당 경로를 열 때 페이지를 렌더링한다 |

- 이 PR의 글 페이지는 **서버 컴포넌트**다. 화면을 만드는 코드가 브라우저로 내려가지 않는다.
- 단, `next/link`는 클라이언트에서 동작하므로 약간의 JavaScript가 브라우저로 간다.

### 5-1. useEffect는 언제 쓰고 언제 쓰지 않나

이 절에서 "빌드 때 HTML이 만들어진다"는 설명은 **PR #3의 정적 배포(`out/`) 기준**이다. PR #1에서도 `generateStaticParams`로 글 페이지를 빌드 때 만들지만, 정적 export 설정은 PR #3에서 추가된다.

이 PR의 글 페이지는 빌드 때 HTML이 만들어지는 서버 컴포넌트다. 그래서 "화면이 그려진 뒤에 실행되는 코드"인 `useEffect`가 필요한 자리가 거의 없다. 프로젝트는 `useEffect`를 외부 시스템과 동기화할 때만 쓴다. 예를 들어 브라우저 API 구독, 타이머, 외부 위젯 연결이 여기에 해당한다. effect는 브라우저에서만 실행되고, 정리(cleanup) 함수로 해제한다.

렌더 중 계산은 effect로 하지 않는다. props나 state에서 파생되는 값은 렌더 중에 바로 계산한다. effect로 state에 복사하면 한 번 더 그리는 낭비와 어긋남이 생긴다.

이벤트 핸들러에서 할 일을 effect로 우회하지 않는다. 클릭이나 입력 같은 사용자 동작에 대한 반응은 핸들러에 두어야 원인이 분명해진다.

빌드 시 실행되는 서버 컴포넌트와 `generateStaticParams`는 빌드 머신에서 돈다. 이 환경에는 브라우저가 없으므로 `useEffect`는 실행되지 않는다. 빌드에 필요한 데이터는 서버 쪽 `async` 함수에서 가져온다(§3-4의 `await renderMarkdown(...)`이 그 예다).

정적 export(PR #3 이후 `out/`)는 GitHub Pages처럼 Node 서버가 없는 곳에 올린다. Server Action은 요청을 받을 서버가 있어야 하므로 이 구성에서는 동작하지 않는다.

#### 규칙을 코드로 강제하는 ESLint 설정

이 정책은 사람의 기억에만 맡기지 않고 ESLint 규칙 `project/no-use-effect`로 막는다. 후속 커밋 [`4d03d39`](https://github.com/kirkim/kirkim.github.io/commit/4d03d39241b5e4d8356a2e2f63b44b27a4fbd360)에서 `web/eslint.config.mjs`에 이 규칙을 `error`로 등록하고, 규칙 본체는 `web/eslint-rules/no-use-effect.mjs`에 있다.

규칙이 잡는 범위는 좁다.

- React에서 가져온 **import/require 바인딩**과 그 **정적 속성**(예: `useEffect` 이름으로 가져온 것, `React.useEffect`)만 본다.
- React 모듈을 가리키는 변수에서 직접 구조 분해한 `useEffect`(`const { useEffect } = React;`)도 본다.
- `react`에서 명시적으로 다시 내보낸 `useEffect`(`export { useEffect } from "react";`)도 본다.
- 다른 객체의 `useEffect` 속성이나, 같은 이름으로 **직접 정의한 로컬 함수**에는 적용하지 않는다.
- 동적 속성 접근(`React[name]()`)과 임의 재할당은 추적하지 않는다.

외부 시스템 동기화처럼 effect가 정말 필요할 때는 한 줄 예외를 쓴다.

```tsx
// eslint-disable-next-line project/no-use-effect -- 외부 시스템 동기화 사유
useEffect(() => { /* 외부 구독 */ }, []);
```

- ESLint는 예외 주석에 `-- 사유`가 있는지도, 그 사유가 타당한지도 **강제하지 않는다.** 사유는 사람이 읽는 기록일 뿐이므로, 리뷰어가 그 줄이 정말 외부 시스템 동기화인지 확인해야 한다.
- 예외는 **바로 다음 한 줄**에만 적용된다. 그 줄 뒤에 있는 다른 `useEffect` 호출은 여전히 규칙에 걸린다.

**확인 방법**

- `npm run lint`를 실행한다. 규칙을 어긴 `useEffect` 호출이 있으면 `project/no-use-effect` 오류가 출력된다.
- 예외 주석을 붙인 줄은 통과하고, 그 바로 뒤의 두 번째 호출은 오류로 잡히는지 확인한다. 이 한 줄 범위가 맞는지 보는 가장 간단한 방법이다.

---

## 6. 코드 따라 읽는 순서

1. `web/content/posts/c/etc/2021-02-23-struct2.md` — 원본 글 하나를 본다. 맨 위 `---` 블록이 front matter다.
2. `web/lib/posts.ts` L23, L49–L67 — 파일명과 front matter에서 slug·카테고리를 뽑는 과정.
3. `web/lib/markdown.ts` L17–L28 — Markdown이 HTML이 되는 과정.
4. `web/app/posts/[...slug]/page.tsx` — `generateStaticParams`(L6)가 목록을 주고, 화면 함수(L10)가 HTML을 넣는다.
5. `web/app/page.tsx` — `map`과 `key`로 목록을 그린다.
6. `web/app/layout.tsx` — `children`이 어디에 들어가는지 본다.

---

## 7. 확인 방법

```bash
git worktree add --detach ../kirkim-pr-01 09953b8
cd ../kirkim-pr-01/web
npm ci --legacy-peer-deps
npm run build
```

확인 포인트:
- 빌드 로그 마지막의 라우트 목록에 `/posts/[...slug]`가 **SSG**(`●`)로 표시되고 `[+162 more paths]`가 보이면 165개 경로가 만들어진 것이다. (이 문서 작성 중 `09953b8`에서 실제로 `Compiled successfully`와 이 표시를 확인했다.)
- `npm run dev` 후 `http://localhost:3000/` 에서 목록이 165개 글을 보여 주는지 확인.
- `http://localhost:3000/posts/c/etc/struct2` 에서 제목이 `[C]구조체(struct)[2] - 패딩`인지 확인.
- 개발자 도구에서 본문의 `<table>`, `<pre><code class="hljs ...">`이 있는지 확인.

---

## 8. 리뷰 시 볼 것

- 글 165개가 빠짐없이 들어왔는가? (목록과 상세 모두 확인)
- 옛 글의 생 HTML과 이미지가 깨지지 않는가?
- 범위를 솔직히 적었는가? (디자인은 최소라고 PR 본문에 명시됨 — 좋은 신호)

## 9. 공식 문서

- JSX의 태그와 속성 이름을 확인한다. [React JSX 문법](https://react.dev/learn/writing-markup-with-jsx)
- JSX 배열과 각 항목의 `key`가 하는 일을 확인한다. [React 목록 렌더링](https://react.dev/learn/rendering-lists)
- 상세 페이지에 필요한 경로를 빌드에서 정하는 방식을 확인한다. [Next.js generateStaticParams](https://nextjs.org/docs/app/api-reference/functions/generate-static-params)
