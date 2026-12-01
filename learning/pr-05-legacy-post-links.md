# PR #5 — 본문 속 옛 글 링크를 새 주소로 바로 잇기

- PR: https://github.com/kirkim/kirkim.github.io/pull/5 · base `feat/next-pages-deploy` ← head `feat/legacy-post-links`
- 커밋: [`677dcaf`](https://github.com/kirkim/kirkim.github.io/commit/677dcaf9cbb3cb890697572c5aa00f6210ba4dfd) (경로 규칙 공통화) · [`e2a2434`](https://github.com/kirkim/kirkim.github.io/commit/e2a2434345a6835a23c922ec0c4db41b351298f4) (본문 링크 변환)

## 한 줄 요약

글 본문에 적힌 옛 Jekyll 주소 링크(`https://kirkim.github.io/c/2021/02/04/strlen.html`)를 **빌드할 때** 새 주소(`/posts/c/string/strlen/`)로 고쳐서, 방문자가 한 번 더 이동(stub 거치기)하지 않게 한다.

---

## 0. 먼저 알아둘 개념

### 0-1. 빌드 시점 변환과 브라우저 시점 이동

- 이전 PR(#3)의 stub은 **옛 주소로 들어온 뒤** 브라우저가 한 번 더 이동하는 구조다.
- 이 PR은 본문 HTML을 만들 때 링크 자체를 바꾼다. 방문자는 링크를 눌러 새 주소로 바로 이동한다.
- 바꾸는 시점은 `next build` 중이다. 브라우저에는 이미 바뀐 HTML만 내려간다. 런타임 코드는 늘지 않는다.

### 0-2. HAST와 rehype 플러그인

- Markdown은 **MDAST**(markdown 구조 트리)를 거쳐 **HAST**(HTML 구조 트리)로 바뀐 뒤 문자열 HTML이 된다.
- HAST 노드는 `{ type: "element", tagName: "a", properties: { href } }` 같은 객체다. 플러그인은 이 객체를 고친다.
- `rehype-raw`는 본문에 직접 쓴 HTML(`<a target="_blank">`)을 HAST 노드로 바꿔 준다. 그래서 **`rehype-raw` 뒤에 둔 플러그인은 Markdown 링크와 생 HTML `<a>`를 같은 모양으로 본다.**

```ts
// lib/markdown.ts (발췌)
.use(rehypeRaw)
.use(rehypeLegacyLinks, { resolve: getLegacyResolver() })  // rehype-raw 뒤
.use(rehypeSlug)
```

- 순서를 바꾸면(raw 앞에 두면) 생 HTML `<a>`는 아직 문자열이라 처리되지 않는다.

### 0-3. percent-encoding과 세그먼트 단위 처리

- URL의 한글과 공백은 `%ED%95%9C`, `%20`처럼 **percent-encoding**된다. 같은 글이라도 주소 문자열이 다를 수 있다.
- 경로를 통째로 `decodeURIComponent`하면 `%2F`가 `/`로 풀려 **경로 구분자가 하나 더 생긴다.** 그래서 `/`로 먼저 나눈 **세그먼트마다** 푼다. 풀린 세그먼트에 `/`가 남으면 잘못된 주소로 보고 건너뛴다.
- 맥 파일명은 한글을 **NFD**(자모 분리)로 들고 오는 경우가 있다. `normalize("NFC")`로 조합형으로 맞춘 뒤 비교한다.

```ts
// lib/legacy-links.ts:31-44 (발췌)
for (const seg of pathname.split("/")) {
  let decoded: string;
  try {
    decoded = decodeURIComponent(seg);   // 세그먼트 단위로 decode
  } catch {
    return null;                          // 깨진 escape는 건너뜀
  }
  if (decoded.includes("/")) return null; // %2F로 생긴 구분자는 거부
  out.push(decoded);
}
return out.join("/").normalize("NFC");
```

### 0-4. 대상 주소를 만드는 공용 규칙 (`toExportHref`)

- 대상 주소는 `/posts/<세그먼트별 인코딩>/`(끝 슬래시)여야 한다. `next.config`의 `trailingSlash: true`와 맞추기 위해서다.
- stub 생성(`gen-redirects`)과 본문 링크 변환이 같은 결과를 내야 한다. 그래서 규칙을 `lib/post-url.ts` 한 곳으로 옮겼다(선행 커밋 `677dcaf`).

```ts
// lib/post-url.ts:19-21
export function toExportHref(destination: string): string {
  return `/posts/${postSegments(destination).map(encodeURIComponent).join("/")}/`;
}
```

---

## 1. 무엇이 바뀌었나 (파일 지도)

| 파일 | 역할 |
|---|---|
| [`web/lib/legacy-links.ts`](https://github.com/kirkim/kirkim.github.io/blob/e2a2434345a6835a23c922ec0c4db41b351298f4/web/lib/legacy-links.ts#L65-L120) | 옛 URL 판별·정규화, `createLegacyLinkResolver`, `rehypeLegacyLinks` 플러그인 |
| [`web/lib/markdown.ts`](https://github.com/kirkim/kirkim.github.io/blob/e2a2434345a6835a23c922ec0c4db41b351298f4/web/lib/markdown.ts#L13-L40) | 파이프라인에 `rehypeLegacyLinks` 추가 (`rehypeRaw` 뒤), 같은 빌드 프로세스에서 resolver를 재사용 |
| [`web/lib/post-url.ts`](https://github.com/kirkim/kirkim.github.io/blob/677dcaf9cbb3cb890697572c5aa00f6210ba4dfd/web/lib/post-url.ts#L7-L21) | `postSegments`, `toExportHref` 공용화 — stub과 본문 링크가 같은 대상을 가리킨다 |
| [`web/scripts/gen-redirects.ts`](https://github.com/kirkim/kirkim.github.io/blob/677dcaf9cbb3cb890697572c5aa00f6210ba4dfd/web/scripts/gen-redirects.ts#L76-L87) | 같은 공용 함수를 쓰도록 정리. 생성 규칙은 그대로 |
| [`legacy-links.test.ts`](https://github.com/kirkim/kirkim.github.io/blob/e2a2434345a6835a23c922ec0c4db41b351298f4/web/lib/legacy-links.test.ts), [`markdown.test.ts`](https://github.com/kirkim/kirkim.github.io/blob/e2a2434345a6835a23c922ec0c4db41b351298f4/web/lib/markdown.test.ts) | 판별 규칙과 파이프라인 회귀 테스트 |

원문 Markdown 파일과 `out/`의 165개 stub은 **건드리지 않는다.** 외부에서 들어오는 옛 주소는 여전히 stub이 처리한다.

---

## 2. 핵심 코드 읽기

### 2-1. 무엇을 바꾸고 무엇을 두는가

```ts
// lib/legacy-links.ts:65-79 (발췌)
export function createLegacyLinkResolver(
  redirects: LegacyRedirect[],
): LegacyLinkResolver {
  const bySource = new Map<string, string>();
  const ambiguous = new Set<string>();
  for (const { source, destination } of redirects) {
    const key = source.normalize("NFC");
    const href = toExportHref(destination);
    const prev = bySource.get(key);
    if (prev !== undefined && prev !== href) ambiguous.add(key);
    bySource.set(key, href);
  }
  // 정규화 후 서로 다른 글로 갈리는 source는 "안정적 일치"가 아니므로 제외
  for (const key of ambiguous) bySource.delete(key);
  // ...
}
```

- 키는 `getRedirects()`(#3, `lib/posts.ts`)가 준 **source를 NFC로 맞춘 값**이다. 같은 목록을 쓰므로 두 처리의 주소 규칙을 한 곳에서 확인할 수 있다.
- 같은 키가 서로 다른 글로 갈리면 `ambiguous`로 모아 맵에서 뺀다. 어느 글이 맞는지 모르는 링크는 바꾸지 않는다.
- 맵에 없는 주소는 `null`을 돌려주고, 플러그인은 `href`를 건드리지 않는다.

### 2-2. 바꾸는 조건 (안정적으로 맞는 것만)

- 대상 호스트는 `kirkim.github.io`만. `https`/`http`, 프로토콜 상대(`//`), 루트 상대(`/`)만 본다.
- 다른 호스트, 비표준 포트, 계정 정보(`user:pw@`), `../` 문서 상대 경로, `mailto:`, `#앵커`는 **손대지 않는다.**
- query와 hash는 그대로 뒤에 붙인다. `?a=1#x`는 `/posts/c/string/strlen/?a=1#x`가 된다.

### 2-3. 플러그인 본체

```ts
// lib/legacy-links.ts:108-114 (발췌)
if (node.type === "element" && node.tagName === "a") {
  const href = node.properties?.href;
  if (typeof href === "string") {
    const next = resolve(href);
    if (next !== null) node.properties!.href = next;
  }
}
```

- `tagName === "a"`만 본다. `img`의 `src`나 `code` 안 텍스트는 대상이 아니다. 코드 예시 속 URL이 바뀌는 사고를 막는다.
- `node.properties?.href`의 `?.`는 속성 객체가 없으면 `undefined`를 돌려준다. 뒤의 `!`는 바로 앞에서 문자열 `href`를 확인했으므로 속성 객체가 있다고 TypeScript에 알려 준다.

### 2-4. 그 밖의 선택 근거

- **같은 글 이름의 다른 분류 글을 자동으로 찾지 않는다.** 예: `/python/.../basic1.html`이 매핑에 없다고 `/c/.../basic1`로 추측하면 틀린 글로 보낼 수 있다. 확정 매핑만 쓰고, 나머지는 원래 주소를 유지한다.
- `getLegacyResolver()`는 같은 빌드 프로세스에서 초기화한 매핑을 재사용한다.

---

## 3. 직접 확인하기

```bash
cd web
npm ci --legacy-peer-deps
npm test
npm run lint
npm run build     # postbuild에서 리다이렉트 파일 생성
npx tsc --noEmit
```

테스트 9개와 린트, 빌드, 타입 검사가 통과했다. #3만 체크아웃한 별도 작업 트리에서도 같은 빌드를 돌려 두 `out/`을 비교했다.

- 리다이렉트 HTML 165개와 전역 CSS는 바이트 단위로 같았다.
- 글 HTML 165개의 본문을 파싱해 비교했다. 32개 글에서 링크 64개가 바뀌었고 새 주소에 해당하는 HTML이 모두 있었다. 나머지 본문은 같았다.
- 매핑에 없는 주소 12개(링크 42개)는 원래 링크를 유지했다.

---

## 4. 리뷰할 때 의심할 지점

1. **플러그인 순서.** `rehypeLegacyLinks`가 `rehypeRaw`보다 앞에 있으면 생 HTML `<a>`가 바뀌지 않는다. `markdown.test.ts`의 첫 테스트가 이를 잡는다.
2. **인코딩 차이.** `%ED%95%9C`와 `한`, NFD와 NFC가 같은 글로 맞춰지는지 본다. `legacy-links.test.ts` 두 번째 테스트가 이를 확인한다.
3. **잘못된 대상 방지.** 매핑에 없는 주소와 애매한 주소가 **원래대로 남는지** 본다. 테스트의 `null` 목록이 기준이다.
4. **stub과의 일치.** 본문 링크와 stub이 같은 `toExportHref` 결과를 쓰는지 `post-url.ts`를 통해 확인한다.

---

## 5. 남은 문제와 다음 작업

- 확정 매핑이 없는 **고유 12개 URL**(42개 링크)은 원래 주소를 유지한다. 분류가 맞는 글을 찾는 일은 별도 결정이 필요하다. [후속]
- 외부 사이트가 옛 주소를 계속 쓰는 경우는 stub이 계속 처리한다. 이 PR로 stub을 없애지 않는다.
- #3이 통합 브랜치에 머지되면 #5의 base를 `feat/next-migration`으로 바꾸고 diff를 확인한다.
