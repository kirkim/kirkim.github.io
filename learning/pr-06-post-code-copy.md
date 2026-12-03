# PR #6 — 글 코드 블록에 복사 버튼 추가

- PR: https://github.com/kirkim/kirkim.github.io/pull/6 · base `feat/next-migration` ← head `feat/post-code-copy`
- 커밋: [`3af4639`](https://github.com/kirkim/kirkim.github.io/commit/3af463977d3e8dfb15a12b17da18db1bb33653f5) `[feat] 글 코드 블록에 복사 버튼을 추가`
- 한 줄 요약: 글 속 코드 블록 오른쪽 위에 "코드 복사" 버튼을 붙였다. 누르면 코드가 클립보드에 들어가고, 실패하면 코드를 선택해 두어 직접 복사할 수 있게 한다.

## 0. 먼저 알아둘 개념

### 0-1. 서버 출력과 브라우저 실행은 다른 곳에서 일어난다

이 블로그는 `next build` 때 글을 HTML 파일로 미리 만든다(정적 export). 빌드 결과물은 파일이라 서버가 요청마다 계산하지 않는다. 그래서 이 기능은 두 층으로 나뉜다.

- **빌드 시점(서버 출력)**: Markdown을 HTML로 바꾸는 중에 코드 블록을 `<div class="code-block">`으로 감싸고 `<button>`을 넣는다. 이 단계는 "버튼이 어디에 있는가"만 정한다.
- **브라우저 시점(실행)**: 버튼을 누르면 JavaScript가 돌아 클립보드에 글자를 넣는다. 정적 HTML에는 이 실행 코드가 없고, 같은 페이지에 함께 내려가는 클라이언트 코드가 담당한다.

즉 "복사 기능이 서버에 있다"가 아니라 "버튼은 서버 출력(HTML)에 있고, 복사 동작은 방문자 브라우저에서 실행된다"가 맞다. iOS 앱에서 빌드 때 만든 화면 구조는 그대로 두고, 탭 이벤트 핸들러만 런타임에 붙이는 것과 같은 나눔이다.

### 0-2. 서버 컴포넌트와 클라이언트 컴포넌트의 경계

App Router의 페이지(`page.tsx`)는 기본이 **서버 컴포넌트**다. 서버 컴포넌트는 자기 코드를 브라우저로 보내지 않고 결과만 보낸다. `"use client"`가 붙은 파일은 **클라이언트 컴포넌트**가 되어 JavaScript가 브라우저로 간다. 클릭처럼 브라우저에서 반응해야 하는 부분은 클라이언트 쪽에 있어야 한다.

이 PR이 택한 경계는 다음과 같다.

- **서버 페이지**(`page.tsx`): 글 본문 HTML 문자열을 만들고, `div.post-content`에 `dangerouslySetInnerHTML`로 직접 출력한다.
- **클라이언트 래퍼**(`PostArticle`, `"use client"`): `className`과 서버 JSX `children`(제목, 헤더 등)을 받아 `<article>`을 그리고, 그 `article`에 클릭 처리를 붙인다. 래퍼는 HTML 문자열을 받지 않는다.

이렇게 나누면 본문 HTML은 서버 페이지가 책임지고, 래퍼는 "클릭이 어디서 일어났는가"만 본다.

### 0-3. 브라우저 클립보드 API

`navigator.clipboard.writeText(text)`는 브라우저가 제공하는 클립보드 쓰기 함수다. iOS의 `UIPasteboard.general.string = text`에 해당하지만 제약이 있다.

- **보안 컨텍스트 필요**: HTTPS(또는 localhost)에서만 동작한다. GitHub Pages는 HTTPS다.
- **사용자 동작 안에서 호출**: 클릭 직후에 호출하는 것이 안전하다. 페이지가 임의로 복사하는 것을 막기 위한 규칙이다.
- **Promise 결과**: 거부되면 reject된다. 그래서 `try/catch`로 감싸고 실패 경로를 따로 둔다.

### 0-4. DOM 이벤트와 이벤트 위임

DOM 이벤트는 사용자가 클릭·입력을 하면 브라우저가 DOM 요소에 보내는 알림이다. 보통은 버튼마다 `onClick`을 붙인다.

본문은 `dangerouslySetInnerHTML`로 넣은 HTML 문자열이라, 그 안의 버튼에는 React가 `onClick`을 붙이지 않는다. 대신 **이벤트 위임**을 쓴다. 바깥 `article` 하나에 리스너를 두고, 클릭 대상(`event.target`)에서 `closest`로 복사 버튼을 찾는다.

```tsx
// post-article.tsx:56-59 (발췌)
const button = target.closest<HTMLButtonElement>(`button[${CODE_COPY_ATTR}]`);
if (!button) return;
const content = button.closest(".post-content");
if (!content || !event.currentTarget.contains(content)) return;
```

- `closest`는 자기 자신부터 위로 올라가며 조건에 맞는 가장 가까운 조상을 찾는다.
- 마지막 줄은 버튼이 본문 영역(`.post-content`) 안에 있을 때만 처리한다는 뜻이다. `article` 안의 다른 버튼은 이 기능과 무관하므로 무시한다.

### 0-5. `data-*` 속성과 상태 표시

`data-code-copy`, `data-copy-state`처럼 `data-`로 시작하는 속성은 HTML이 허용하는 사용자 정의 속성이다. 서버 HTML과 클라이언트 코드가 같은 이름으로 대상을 찾게 해 준다. CSS도 `[data-copy-state="copied"]`로 상태별 모양을 고른다.

### 0-6. rehype 플러그인 순서

Markdown은 HAST(HTML 구조 트리)를 거쳐 문자열 HTML이 된다. 플러그인은 이 트리를 고치며, **앞 플러그인의 결과를 뒤 플러그인이 본다.** 이 PR에서 순서는 다음과 같다([`web/lib/markdown.ts` L21-L28](https://github.com/kirkim/kirkim.github.io/blob/3af463977d3e8dfb15a12b17da18db1bb33653f5/web/lib/markdown.ts#L21-L28)).

1. `rehypeRaw` — 본문 생 HTML을 트리로 바꿈
2. `rehypeSlug` — heading에 `id` 부여
3. `rehypeHighlight` — 코드에 `.hljs` 클래스와 `span` 추가
4. `rehypeCodeCopy` — 하이라이트가 끝난 `pre > code`를 감싸고 버튼 추가([L26](https://github.com/kirkim/kirkim.github.io/blob/3af463977d3e8dfb15a12b17da18db1bb33653f5/web/lib/markdown.ts#L26))

`rehypeCodeCopy`를 하이라이트 앞에 두면 `pre`의 자식 구조가 달라져 복사 대상과 하이라이트 결과가 어긋날 수 있다. 그래서 뒤에 둔다.

## 1. 무엇이 바뀌었나 (파일 지도)

- [`web/lib/rehype-code-copy.ts`](https://github.com/kirkim/kirkim.github.io/blob/3af463977d3e8dfb15a12b17da18db1bb33653f5/web/lib/rehype-code-copy.ts) — 빌드 때 `pre > code`를 `div.code-block`으로 감싸고, 버튼과 상태 영역(`role="status"`)을 넣는 HAST 플러그인 (새 파일)
- [`web/lib/markdown.ts`](https://github.com/kirkim/kirkim.github.io/blob/3af463977d3e8dfb15a12b17da18db1bb33653f5/web/lib/markdown.ts) — `rehypeCodeCopy`를 highlight 뒤에 추가 (2줄)
- [`web/app/posts/[...slug]/post-article.tsx`](https://github.com/kirkim/kirkim.github.io/blob/3af463977d3e8dfb15a12b17da18db1bb33653f5/web/app/posts/%5B...slug%5D/post-article.tsx) — `"use client"` 래퍼 `PostArticle`. `className`과 `children`을 받아 `<article>`로 그리고, 클릭 위임과 복사·실패 선택·2초 뒤 문구 복원을 맡는다 (새 파일)
- [`web/app/posts/[...slug]/page.tsx`](https://github.com/kirkim/kirkim.github.io/blob/3af463977d3e8dfb15a12b17da18db1bb33653f5/web/app/posts/%5B...slug%5D/page.tsx) — 기존 `article`을 `PostArticle`로 바꾸고, 본문 `div`는 서버 페이지에 그대로 둔다 (5줄 변경)
- [`web/app/globals.css`](https://github.com/kirkim/kirkim.github.io/blob/3af463977d3e8dfb15a12b17da18db1bb33653f5/web/app/globals.css) — 버튼 위치, 상태 색, 터치·고대비 대응 (L126-L216)

## 2. 핵심 코드 읽기

### 2-1. 최종 구조: 서버 페이지와 클라이언트 래퍼

```tsx
// page.tsx:40-57 (구조 요약)
<PostArticle className="mx-auto w-full max-w-3xl px-5 py-12">
  <Link href="/">← 목록으로</Link>
  <header>…제목·날짜…</header>
  <div className="post-content" dangerouslySetInnerHTML={{ __html: html }} />
</PostArticle>
```

```tsx
// post-article.tsx:43-49, 89-93 (구조 요약)
export function PostArticle({ className, children }: { className?: string; children: ReactNode }) {
  // …
  return (
    <article className={className} onClick={handleClick}>
      {children}
    </article>
  );
}
```

- 본문 HTML은 서버 페이지가 `renderMarkdown`으로 만들어 `div.post-content`에 직접 출력한다. 래퍼는 HTML 문자열을 받지 않는다.
- `children`은 서버 페이지가 만든 JSX다. 래퍼는 그 안을 바꾸지 않고 `article`로 감싸기만 한다.
- `onClick`이 `article`에 있으므로, 본문 `div`의 클릭도 `article`까지 올라와 처리된다. 처리 여부는 `.post-content` 조건으로 정한다.

### 2-2. 블록을 감싸고 버튼을 붙이기 (빌드 시점)

```ts
// web/lib/rehype-code-copy.ts:17-23 (발췌)
function isCodeBlock(node: ElementContent): node is Element {
  if (!isElement(node, "pre")) return false;
  const meaningful = node.children.filter(
    (child) => !(child.type === "text" && child.value.trim() === ""),
  );
  return meaningful.length === 1 && isElement(meaningful[0], "code");
}
```

- 공백 텍스트를 뺀 뒤 자식이 `code` 하나뿐인 `pre`만 코드 블록으로 본다. 다른 구조의 `pre`는 건드리지 않는다.
- `node is Element`는 TypeScript 타입 가드다. 조건이 참이면 뒤에서 `Element`로 다뤄도 된다는 뜻이고, 실행 결과에는 영향이 없다.

```ts
// web/lib/rehype-code-copy.ts:47-52 (감싼 결과)
// <div class="code-block">
//   <button type="button" class="code-copy-button" data-code-copy>코드 복사</button>
//   <span role="status" class="code-copy-status" data-code-copy-status></span>
//   <pre class="hljs">…</pre>
// </div>
```

- `type="button"`(L30)은 버튼이 폼 안에서 제출 동작을 하지 않게 한다. 기본값이 `submit`이므로 명시한다.
- 상태 영역은 블록마다 따로 둔다(L36-L46). 한 블록의 안내가 다른 블록의 안내를 덮어쓰지 않게 하기 위해서다.
- 플러그인은 문자열이 아니라 트리를 고치므로 이스케이프 실수를 피한다. 순회는 `visit`(L55-L62)이, 진입점은 `rehypeCodeCopy`(L69-L73)가 맡는다.

### 2-3. 클릭 위임과 복사 (브라우저 시점)

```tsx
// post-article.tsx:73-74 (발췌)
const ok = await copyText(code.textContent ?? "");
if (!ok) selectContents(code);
```

- `code.textContent`는 보이는 글자를 이어 붙인 문자열이다. 하이라이트 `span`의 글자는 포함되고 태그는 빠진다. 들여쓰기와 줄바꿈은 그대로 남는다.
- `copyText`(L17-L26)는 `navigator.clipboard.writeText`가 없거나 거부되면 `false`를 돌려준다.
- 실패하면 `selectContents`(L28-L36)가 `Range`로 코드 영역을 선택해, 사용자가 직접 복사할 수 있게 한다.

```tsx
// post-article.tsx:76-78 (발췌)
button.textContent = ok ? CODE_COPY_LABEL.copied : CODE_COPY_LABEL.failed;
button.dataset.copyState = ok ? "copied" : "failed";
status.textContent = ok ? MESSAGE.copied : MESSAGE.failed;
```

- 본문은 React가 관리하지 않는 HTML이므로, React state로 버튼 문구를 바꾸면 다시 그려지지 않는다. 그래서 DOM을 직접 바꾼다.
- 상태 값은 `data-copy-state`에 두고, CSS가 이 값으로 색을 고른다(`globals.css` L185-L196).

### 2-4. 타이머와 중복 클릭

- `WeakMap`에 버튼별 복원 타이머를 보관한다(L51). 같은 버튼을 다시 누르면 이전 타이머를 취소한다(L67). 버튼이 사라지면 `WeakMap` 항목도 정리된다.
- `pending` 상태(L61, L68)는 `await` 동안 같은 버튼의 중복 요청을 막는다.
- 2초 뒤 문구를 되돌리는 값은 `RESET_MS = 2000`이다(L80-L86).

### 2-5. useEffect를 쓰지 않은 이유

필요한 리스너는 JSX의 `onClick` 속성 하나뿐이다(L90). 마운트 뒤 구독이나 데이터 요청이 없으므로 `useEffect`가 필요 없다. 이 저장소는 `useEffect` 기본 사용을 ESLint로 제한하고 있다(PR #1 후속, [`4d03d39`](https://github.com/kirkim/kirkim.github.io/commit/4d03d39)). 정적 export에서도 HTML은 미리 만들어지고, 클릭 처리는 hydration 뒤 `onClick`으로 붙는다.

## 3. 검증

- 이 PR 브랜치에서 전체 `npm run lint`가 통과했다.
- 이 PR 브랜치에서 `npm run build`가 통과했다.
- PR #3의 배포 설정과 목차 브랜치를 임시로 합쳐 정적 export를 실행했다. 글 165개와 리다이렉트 165개가 생성됐다.
- Chrome 390px 화면에서 클릭과 Enter 키로 클립보드에 실제 복사되는지 확인했다. 클립보드 쓰기를 거부했을 때 코드가 선택되고 실패 안내가 표시되는 것도 확인했다.

### 재현 방법

```bash
cd web
npm ci --legacy-peer-deps
npm run lint
npm run build
```

- 빌드 결과에서 코드가 있는 글의 HTML에 `class="code-block"`과 `data-code-copy` 버튼이 있는지 본다.
- 브라우저에서 HTTPS 주소(또는 localhost)로 글을 열고, 버튼을 누른 뒤 붙여넣기로 코드가 들어가는지 본다. 문구가 "복사됨"으로 바뀌었다가 2초 뒤 "코드 복사"로 돌아오는지 본다.
- 클립보드 권한을 막은 상태에서 누르면 "복사 실패" 문구가 나오고 코드가 선택되는지 본다.
- 640px 이하 폭에서 버튼 크기와 긴 첫 줄 겹침을 본다.

## 4. 리뷰할 때 의심할 지점

- **경계**: 래퍼는 `className`과 `children`만 받는다. 본문 HTML은 서버 페이지에서 `div.post-content`로 직접 출력되는지 확인한다(`page.tsx` L53-L56).
- **위임 범위**: 처리 조건은 `button[data-code-copy]`이면서 `.post-content` 안에 있을 때다. 헤더 쪽 다른 버튼은 무시된다.
- **순서**: `rehypeCodeCopy`가 `rehypeHighlight` 뒤에 있는지 `markdown.ts` L25-L26에서 확인한다.
- **감싸는 조건**: `pre > code` 하나만 있는 블록만 감싼다. 다른 구조의 `pre`에는 버튼이 없다.
- **`textContent` 범위**: 하이라이트 글자와 줄바꿈이 실제 글에서 그대로 복사되는지 본다.
- **상태 문구**: 스크린 리더에서 `role="status"` 안내가 읽히는지 본다.

## 5. 남은 문제와 다음 작업

- 직접 브라우저 검증은 Chrome에서 수행했다.
- 버튼 문구는 한국어로 고정돼 있다. 다국어 설정이 생기면 `site-config`로 옮긴다.
- 정적 산출물은 PR #3의 `output: "export"` 설정을 함께 적용했을 때 `web/out`에 생성된다.
