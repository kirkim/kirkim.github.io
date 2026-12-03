# PR #7 — 글 상세 목차 추가

- PR: https://github.com/kirkim/kirkim.github.io/pull/7 · base `feat/next-migration` ← head `feat/post-toc`
- 커밋: [`ae1ef79`](https://github.com/kirkim/kirkim.github.io/commit/ae1ef791d69c4407af5480d73e76cc56f690b0ff) `[feat] 글 상세에 정적 목차를 추가`
- 한 줄 요약: 글 상세 페이지 제목 아래에 본문 heading(h2~h6)으로 만든 목차를 보여준다. 목차 링크를 누르면 해당 제목으로 스크롤된다.

## 0. 먼저 알아둘 개념

### 0-1. heading의 `id`와 프래그먼트(`#`)

HTML의 `<h2 id="설치">`처럼 요소에 `id`가 있으면, 주소 끝에 `#설치`를 붙여 그 요소로 **같은 페이지 안에서 이동**할 수 있다. 이 `#` 뒤의 부분을 **프래그먼트**(fragment)라고 부른다. 브라우저는 서버에 다시 요청하지 않고 스크롤만 한다.

- 목차 링크 `<a href="#설치">`는 페이지를 떠나지 않고 같은 페이지의 `id="설치"` 요소로 이동한다.
- 같은 `id`가 여러 번 나오면 브라우저는 **문서 순서상 처음** 요소로 이동한다. 이 PR이 중복 `id`를 따로 거르는 이유다.
- iOS의 `scrollToRow(at:)`처럼 목적지를 식별자로 지정하는 것과 비슷하지만, 식별자가 HTML 속성이고 주소 자체에 들어간다.

### 0-2. rehype-slug: heading에 `id`를 붙이는 플러그인

Markdown의 `## 설치` 같은 heading은 기본적으로 `id`가 없다. `rehype-slug`는 HAST 트리에서 `h1`~`h6`을 찾아 글자로부터 slug(URL에 쓸 수 있는 식별자)를 만들어 `id`를 붙인다. 한글 제목은 한글 그대로 slug가 되는 경우가 많다.

HAST는 HTML 구조를 나타내는 트리다. 플러그인은 문자열이 아니라 이 트리의 노드(`{ type: "element", tagName: "h2", properties: { id } }`)를 고친다.

### 0-3. 같은 HTML 파이프라인에서 목차를 모으기

이 PR에서 가장 중요한 설계는 **목차의 id와 본문의 id가 같은 파이프라인에서 나온다**는 점이다. 목차를 따로 `slug` 함수로 계산하면, 본문과 조금이라도 다를 때 링크가 깨진다. 그래서 목차는 **rehype-slug가 끝난 트리에서 읽기만** 한다.

```ts
// web/lib/markdown.ts:76-79 (발췌)
.use(rehypeRaw)
.use(rehypeSlug)
.use(rehypeCollectToc(toc))   // rehype-slug 뒤에서 id와 글자를 읽음
.use(rehypeHighlight, { detect: true, ignoreMissing: true })
```

- `rehypeCollectToc`는 트리를 바꾸지 않는다. 읽어서 배열에 담기만 한다. 그래서 HTML 결과는 목차를 모으지 않을 때와 같다.
- 본문 HTML과 목차를 같은 `renderHtml` 함수(L71-L82)에서 만든다. 두 결과가 같은 규칙을 따르도록 하기 위해서다.

### 0-4. `encodeURIComponent`: 주소에 쓸 문자열 만들기

URL에는 공백, 한글, `#`, `?` 같은 문자가 그대로 들어갈 수 없다. `encodeURIComponent("설치 방법")`은 `%EC%84%A4%EC%B9%98%20%EB%B0%A9%EB%B2%95`처럼 바꾼다. 목차의 `href`를 `#${encodeURIComponent(id)}`로 만들면, id에 공백이나 특수문자가 섞여도 주소 형태가 깨지지 않는다([`post-toc.tsx` L38](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/app/posts/%5B...slug%5D/post-toc.tsx#L38)).

- 이 값은 프래그먼트 하나를 통째로 다루므로 `encodeURIComponent` 하나로 충분하다. 경로처럼 `/`를 구분자로 나눠 인코딩하는 방식과는 다르다.

### 0-5. 중첩 목록과 제목 단계

heading은 `h2`, `h3`, `h4`처럼 단계가 있다. 목차를 보기 좋게 하려면 `h3`을 바로 위 `h2`의 자식으로 들여 써야 한다. 평평한 배열을 트리로 바꾸는 작업이 필요하다. 글마다 단계가 빠질 수 있다(예: `h2` 다음 바로 `h4`). 이 경우에도 가장 가까운 더 얕은 heading의 자식이 되게 한다.

## 1. 무엇이 바뀌었나 (파일 지도)

- [`web/lib/markdown.ts`](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/lib/markdown.ts) — `TocItem` 타입(L11), `rehypeCollectToc`(L42-L60), `renderHtml`(L71-L82), `renderMarkdownWithToc`(L90-L96) 추가. 기존 `renderMarkdown`은 `renderHtml`을 거쳐 같은 HTML을 돌려준다
- [`web/app/posts/[...slug]/post-toc.tsx`](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/app/posts/%5B...slug%5D/post-toc.tsx) — 서버 컴포넌트 `PostToc`. 평평한 목록을 `buildTree`(L12-L24)로 중첩 목록으로 바꾸고 `nav`로 그린다 (새 파일)
- [`web/app/posts/[...slug]/page.tsx`](https://github.com/kirkim/kirkim.github.io/blob/ae1ef791d69c4407af5480d73e76cc56f690b0ff/web/app/posts/%5B...slug%5D/page.tsx) — `renderMarkdownWithToc`를 쓰고(L37), 제목 아래에 `PostToc`을 둔다(L53)

## 2. 핵심 코드 읽기

### 2-1. 목차 수집: 읽기만 하는 rehype 플러그인

```ts
// web/lib/markdown.ts:42-60 (발췌)
function rehypeCollectToc(toc?: TocItem[]) {
  return () => {
    if (!toc) return;                    // toc가 없으면 순회 자체를 건너뜀
    return (tree: HastNode) => {
      const seen = new Set<string>();
      const walk = (node: HastNode) => {
        const id = node.properties?.id;
        if (typeof id === "string" && id && !seen.has(id)) {
          seen.add(id);
          const level = TOC_HEADING.exec(node.tagName ?? "");
          const text = level ? textOf(node).replace(/\s+/g, " ").trim() : "";
          if (level && text) toc.push({ depth: Number(level[1]), id, text });
        }
        node.children?.forEach(walk);
      };
      walk(tree);
    };
  };
}
```

- `TOC_HEADING = /^h([2-6])$/`(L27)은 `h2`~`h6`만 통과시킨다. `h1`은 글 제목이므로 목차에서 뺀다.
- `seen` 집합(L46)은 **문서 순서상 처음 나온 `id`만** 기록한다(L49-L50). 앞 요소(예: `div`)가 같은 `id`를 이미 가졌다면, 뒤의 heading은 해시 이동 대상이 되지 못하므로 목차에서도 뺀다. HTML은 바꾸지 않는다.
- `node.children?.forEach(walk)`(L55)는 재귀로 트리 전체를 돈다. `?.`는 `children`이 없을 때 오류 없이 넘어가는 옵셔널 체이닝이다.
- 글자는 `textOf`(L29)로 자식 텍스트를 모두 이어 붙이고, 공백을 한 칸으로 줄인다. 글자가 비어 있으면 목록에 넣지 않는다(L53).

```ts
// 일반 예시: 글자가 없는 heading은 링크할 수 없어 생략된다
// <h2 id="a"></h2>      → 목차에 없음
// <h2 id="b">설치</h2>  → { depth: 2, id: "b", text: "설치" }
```

### 2-2. 중첩 목록 만들기: 스택

```ts
// web/app/posts/[...slug]/post-toc.tsx:15-22 (발췌)
for (const item of items) {
  const node: TocNode = { ...item, children: [] };
  while (stack.length && stack[stack.length - 1].depth >= node.depth) {
    stack.pop();                          // 같거나 더 깊은 것은 닫는다
  }
  (stack.length ? stack[stack.length - 1].children : root).push(node);
  stack.push(node);
}
```

- 스택의 맨 위는 "지금 열려 있는 가장 가까운 상위 제목"이다. 새 항목의 단계가 그보다 얕거나 같으면 스택에서 꺼낸다(L17-L19).
- 남은 스택 맨 위가 새 항목의 부모다. 스택이 비었으면 최상위에 넣는다.
- 예: `h2 A`, `h3 A-1`, `h4 A-1-a`, `h2 B`를 순서대로 넣으면 `A`의 자식은 `A-1`, `A-1`의 자식은 `A-1-a`, `B`는 최상위가 된다.

### 2-3. 서버 컴포넌트로 그리기

```tsx
// post-toc.tsx:54-68 (발췌)
export function PostToc({ items }: { items: TocItem[] }) {
  if (!items.length) return null;         // 제목이 없으면 목차 자체를 생략
  return (
    <nav aria-label="목차">
      …
      <TocList nodes={buildTree(items)} />
    </nav>
  );
}
```

- `"use client"`가 없다. 목차는 정적 링크뿐이라 브라우저로 보낼 클라이언트 코드가 없다. 해시 이동은 브라우저 기본 동작이다.
- `items`가 비어 있으면 `null`을 돌려준다. 제목이 없는 글에 빈 목차 박스가 뜨지 않는다.
- `aria-label="목차"`는 `nav` 영역의 이름을 스크린 리더에 알린다.

### 2-4. 서버 페이지에서 연결

```tsx
// page.tsx:37, 53-56 (발췌)
const { html, toc } = await renderMarkdownWithToc(getPostBody(post));
…
<PostToc items={toc} />
<div className="post-content" dangerouslySetInnerHTML={{ __html: html }} />
```

- 한 번의 렌더링으로 HTML과 목차를 같이 얻는다. 글을 두 번 파싱하지 않는다.
- 목차가 본문 `div`보다 먼저 나온다. 제목 아래, 본문 위다.

## 3. 검증

- 이 PR 브랜치에서 전체 `npm run lint`가 통과했다.
- 이 PR 브랜치에서 `npm run build`가 통과했다.
- PR #3의 배포 설정과 코드 복사 브랜치를 임시로 합쳐 정적 export를 실행했다. 글 165개 중 161개에서 목차가 나타났으며 링크 1,638개가 모두 실제 본문 제목을 가리켰다.
- Chrome에서 JavaScript를 비활성화한 상태에서도 목차 링크가 해당 제목으로 이동했다.

### 재현 방법

```bash
cd web
npm ci --legacy-peer-deps
npm run lint
npm run build
```

- 빌드 결과에서 목차 링크의 `href`(`#` + 인코딩된 id)와 본문 heading의 `id`가 같은 값인지 본다.
- 브라우저에서 목차 링크를 눌러 해당 제목으로 스크롤되는지 본다. 한글 제목이 있는 글을 고른다.
- 제목이 하나도 없는 글에서 목차 박스가 없는지 본다.
- 같은 제목이 두 번 나오는 글에서 목차에 중복 항목이 없는지 본다.

## 4. 리뷰할 때 의심할 지점

- **id 일치**: 목차 `href`는 `encodeURIComponent(id)`, 본문 `id`는 rehype-slug 결과다. 한글과 특수문자 제목에서 둘이 같은 대상을 가리키는지 본다.
- **순서**: `rehypeCollectToc`가 `rehypeSlug` 뒤에 있어야 한다(`markdown.ts` L77-L78). 앞에 있으면 `id`가 없어 목차가 비게 된다.
- **중복 id**: 같은 `id`가 앞 요소에 있으면 뒤 heading은 목차에서 빠진다. 의도된 동작인지 실제 글로 확인한다.
- **단계 점프**: `h2` 다음 `h4`가 와도 `h2`의 자식이 되는지 본다.
- **`h1` 제외**: 글 제목 `h1`을 목차에서 뺀 것이 맞는지 본다.
- **기존 호출자**: `renderMarkdown`은 목차 없이 같은 HTML을 돌려준다. 다른 호출자가 있다면 결과가 같은지 본다.

## 5. 남은 문제와 다음 작업

- 목차 펼침·접힘, 현재 위치 강조는 이 PR 범위 밖이다.
- 정적 산출물은 PR #3의 `output: "export"` 설정을 함께 적용했을 때 `web/out`에 생성된다.
