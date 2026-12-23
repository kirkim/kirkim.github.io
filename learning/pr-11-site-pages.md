# PR #11 — About·Portfolio 독립 페이지와 메뉴, 구 주소 복원

- PR: https://github.com/kirkim/kirkim.github.io/pull/11
- 구현 커밋: [`6727146`](https://github.com/kirkim/kirkim.github.io/commit/6727146536a7e926d3f4dc5aaa11c8072bba5e72) `[feat] About과 Portfolio 독립 페이지 및 메뉴 복원`
- 한 줄 요약: 구 Jekyll 사이트의 루트 페이지 두 개를 마크다운 원문 그대로 옮겨 독립 페이지로 다시 세우고, 헤더에 사이트 메뉴를 복원했다. 옛 주소(`/about.html`, `/portfolio.html`)는 정적 export에서도 열리도록 stub 파일을 만든다.

> 읽는 시간: 약 5~10분.

## 1. 이 PR이 필요한 이유

이관 전 사이트에는 글 목록 말고도 "누구인가"를 보여 주는 루트 페이지가 두 개 있었다. 이관 과정에서 글 목록과 카테고리만 옮겨지고, 이 두 페이지와 헤더의 메뉴 링크는 빠져 있었다.

여기서 두 가지를 같이 풀어야 했다.

1. **페이지를 다시 세운다.** 원문은 `content/pages/`에 두고, 글과 같은 마크다운 렌더러로 그린다.
2. **옛 주소를 살린다.** 검색 결과나 외부 링크에는 `/about.html`이 남아 있다. 이 주소가 404가 되면 기존 유입이 끊긴다.

이 PR에서 **원문을 고치지 않는다**는 것이 공통 원칙이다. 오타와 옛 문체도 그대로 둔다. 원문 보존과 화면 개선이 부딪히면 원문 보존을 택했다.

## 2. 구조 결정

관련 코드 [`site-pages.ts`](https://github.com/kirkim/kirkim.github.io/blob/6727146536a7e926d3f4dc5aaa11c8072bba5e72/web/lib/site-pages.ts), [`SiteHeader.tsx`](https://github.com/kirkim/kirkim.github.io/blob/6727146536a7e926d3f4dc5aaa11c8072bba5e72/web/app/_components/SiteHeader.tsx), [`SitePageNav.tsx`](https://github.com/kirkim/kirkim.github.io/blob/6727146536a7e926d3f4dc5aaa11c8072bba5e72/web/app/_components/SitePageNav.tsx), [`gen-redirects.ts`](https://github.com/kirkim/kirkim.github.io/blob/6727146536a7e926d3f4dc5aaa11c8072bba5e72/web/scripts/gen-redirects.ts).

### 2.1 원문, 로더, 화면

```
content/pages/about.md, portfolio.md   ← 원문(front matter + 마크다운)
        ↓
lib/site-pages.ts (서버 전용, node:fs)   ← 원문 읽기, 메뉴 순서, 주석 제거, 렌더
        ↓
app/about/page.tsx, app/portfolio/page.tsx ← metadata + StaticPage
app/_components/StaticPage.tsx          ← 제목, 안내문, 본문 틀
app/_components/SitePageNav.tsx         ← 헤더 메뉴 (클라이언트: 현재 경로 필요)
```

글 상세(`posts/[...slug]`)와 같은 기존 `.post-content` 스타일을 사용한다. 독립적으로 동작하며, PR #10의 스타일 개선을 병합하면 독립 페이지에도 적용된다.

메뉴 순서는 원문 front matter의 `order` 값으로 정한다. 코드에 순서를 하드코딩하지 않아, 원문에서 순서를 바꾸면 메뉴도 따라 바뀐다. 테스트가 이 순서를 고정해서 확인한다.

### 2.2 서버와 클라이언트의 경계

이 PR에서 경계는 PR #9, #10과 같은 규칙을 따른다.

- `lib/site-pages.ts`는 `node:fs`로 원문을 읽는다. 클라이언트 코드에 들어가면 빌드가 깨진다.
- 그래서 `SitePageNav`(클라이언트)는 **링크 목록을 props로 받고**, 현재 경로만 `usePathname()`으로 읽는다.
- `SiteHeader`(서버)가 `getSitePageLinks()`를 호출해 목록을 만든 뒤 `SitePageNav`에 넘긴다.

<details>
<summary>펼쳐서 보기: 왜 현재 경로를 클라이언트에서 읽나</summary>

- 공유 루트 레이아웃의 헤더는 클라이언트 경로 이동 시 유지된다. 현재 페이지 표시가 경로 변화에 따라 갱신되도록 `usePathname`을 사용한다.
- `usePathname()`은 클라이언트에서 실행되며, 정적 HTML이 만들어진 뒤 브라우저에서 현재 주소를 읽는다. 그래서 메뉴 컴포넌트만 `"use client"`로 두었다.
- 클라이언트 컴포넌트는 props로 받은 데이터만 그린다. 원문 파일을 직접 읽지 않는다. 서버 전용 모듈이 클라이언트 번들에 들어가는 실수를 빌드 단계에서 막는 방식이다.

</details>

### 2.3 헤더 두 줄

헤더는 두 줄로 나뉜다.

- **윗줄**: 브랜드(홈 링크)와 사이트 메뉴(About, Portfolio). 화면 폭과 무관하게 같은 줄에 있다.
- **아랫줄**: "카테고리" 라벨이 붙은 글 카테고리 링크. 개수가 많아서 가로 스크롤한다.

두 메뉴를 각각 `nav`로 두고 이름을 다르게 붙였다(`사이트 메뉴`, `카테고리`). 보조 기기에서 두 묶음이 서로 다른 랜드마크로 읽힌다.

현재 페이지 표시는 `aria-current="page"`를 쓴다. 독립 페이지는 한 주소가 한 화면이므로, 목록 필터에서 쓰던 `aria-current="true"`와 다르다(PR #12의 태그 칩과 비교하면 쓰임이 갈린다).

## 3. HTML 주석 제거: 숨긴 내용이 소스에 남지 않게

### 3.1 문제

원문에는 공개 화면에 보이지 않게 **HTML 주석(`<!-- … -->`)으로 숨긴 항목**이 있을 수 있다. 주석은 화면에는 안 보이지만, 렌더러가 HTML을 그대로 통과시키면(`rehype-raw`) 정적 파일의 소스에 그대로 남는다. 누구나 소스 보기로 읽을 수 있다.

그래서 **렌더 전에 원문 문자열에서** 주석을 지운다.

```ts
const HTML_COMMENT = /<!--[\s\S]*?(?:-->|$)/g;

export function stripHtmlComments(raw: string): string {
  return raw.replace(HTML_COMMENT, "");
}
```

- `[\s\S]*?`는 줄바꿈을 포함해 가장 짧게 맞춘다. 여러 줄 주석도 지워진다.
- `(?:-->|$)`는 닫는 `-->`가 없으면 문서 끝까지 지운다. 닫히지 않은 주석이 뒤의 내용을 숨기는 것으로 보고, 그 뒤를 모두 버린다. 테스트가 이 경계를 고정한다.

<details>
<summary>펼쳐서 보기: 렌더 뒤가 아니라 렌더 전에 지우는 이유</summary>

- 화면에 안 보이는 것과 소스에 없는 것은 다르다. 렌더된 HTML 결과에서 `display:none`으로 숨기면 소스에는 그대로 남는다.
- 주석을 렌더 뒤에 지우려면 HTML 파서를 한 번 더 돌려야 한다. 원문 문자열에서 한 번 지우는 쪽이 단순하고, 테스트도 문자열로 쓸 수 있다.
- 한계: 이 정규식은 **원문 전체**에 적용되므로, 코드 블록 안에 `<!--` 문자열을 예시로 적으면 그 부분도 지워진다. 이 문서 작성 시점에 원문에서 그런 사례가 있는지는 확인하지 않았다. 원문이 바뀌면 다시 확인해야 한다.

</details>

테스트 세 개가 이 동작을 고정한다.

- 닫히지 않은 주석은 문서 끝까지 지운다.
- 여러 줄 주석은 줄바꿈까지 포함해 지운다.
- 렌더된 결과(`getSitePage("portfolio")`)에 주석 시작 문자열과 숨긴 항목 제목이 남지 않는다. 보존해야 할 공개 항목은 그대로 있는지도 함께 확인한다.

## 4. 구 주소 복원: 정적 export의 리다이렉트

### 4.1 왜 서버 리다이렉트를 쓸 수 없나

`output: "export"`로 만든 사이트는 서버가 없다. `next.config`의 `redirects()`는 빌드 결과에 응답 규칙을 남기지 않으므로 동작하지 않는다. GitHub Pages도 임의의 HTTP 리다이렉트를 설정할 수 없다.

그래서 **옛 주소 자리에 실제 HTML 파일을 만든다.** 그 파일은 다음 세 장치를 가진다.

- `<meta http-equiv="refresh">`: 브라우저를 바로 새 주소로 보낸다.
- `<link rel="canonical">`: 검색 엔진에 "대표 주소는 새 주소"라고 알린다.
- 본문의 "여기" 링크: 자동 이동이 꺼져 있거나 실패할 때 사람이 누를 수 있다.

```html
<link rel="canonical" href="https://kirkim.github.io/about/">
<meta http-equiv="refresh" content="0; url=/about/">
<p>이 페이지는 이동했습니다. 자동으로 이동하지 않으면 <a href="/about/">여기</a>를 클릭하세요.</p>
```

<details>
<summary>펼쳐서 보기: meta refresh와 canonical의 차이</summary>

- `meta refresh`는 브라우저가 실제로 페이지를 이동시키는 동작이다. 사용자가 보는 화면을 바꾼다.
- `canonical`은 검색 엔진에 "이 내용의 대표 주소"를 알리는 힌트다. 이동 자체를 일으키지 않는다.
- 둘이 같은 주소를 가리켜야 한다. 다르면 검색 엔진과 사용자가 서로 다른 곳을 보게 된다.
- 세 장치가 모두 같은 새 주소를 가리키는지 검증 스크립트가 본다(6절).

</details>

### 4.2 옛 주소 규칙

Jekyll은 루트의 `about.md`를 `/about.html`로 게시했다. 이 규칙을 따라 `getSitePageRedirects()`가 짝을 만든다.

- `/about.html` → `/about/`
- `/portfolio.html` → `/portfolio/`

이 짝은 `lib/site-pages.ts`에 있고, 글의 옛 주소 목록과 같은 스크립트(`scripts/gen-redirects.ts`)가 처리한다.

### 4.3 검사를 한 함수로 모은다

PR #11 이전에는 글 stub를 만드는 검사가 `main()` 안에 직접 있었다. 이번에 페이지 stub를 추가하면서 검사를 `writeStub()` 한 곳으로 모았다.

```
1. 구 주소 형식 검사     (/ 로 시작, .. 금지)
2. 대상 파일 존재 검사   (out/<새 주소>/index.html)
3. out/ 밖 경로 차단     (path.resolve 결과가 out/ 안인지)
4. 중복 경로 차단        (usedPaths Set)
5. 덮어쓰기 금지 쓰기    (flag: "wx")
```

종류가 늘어도 이 다섯 검사를 빠뜨리지 않게 하려는 것이다. 종류마다 다른 부분은 "새 주소 → 대상 파일" 변환 하나뿐이다.

<details>
<summary>펼쳐서 보기: wx 플래그</summary>

- `fs.writeFileSync(path, data, { flag: "wx" })`는 파일이 **이미 있으면 실패**한다(`EEXIST`). 기본값 `w`는 있으면 덮어쓴다.
- 여기서는 실제 페이지(`out/about/index.html`)를 stub로 덮어쓰면 안 되므로 `wx`를 쓴다.
- 중복 경로 검사와 `wx`는 역할이 다르다. 중복 검사는 **같은 실행 안**의 충돌을, `wx`는 **이미 만들어진 파일**과의 충돌을 막는다.

</details>

### 4.4 `.html`과 슬래시 주소가 함께 있는 이유

`out/about.html`(stub)과 `out/about/index.html`(실제 페이지)은 서로 다른 파일이다. 같은 디렉터리에 공존해도 충돌하지 않는다. 구 주소는 `.html` 파일, 새 주소는 디렉터리 안의 `index.html`이다.

새 주소를 **소문자·숫자·하이픈 한 단계**(`^/[a-z0-9-]+/$`)로 제한했다. 페이지 slug는 `SITE_PAGE_SLUGS`에 고정된 목록이라 인코딩이 필요 없다. 다른 모양이 들어오면 빌드가 실패하도록 해서 문제를 바로 드러낸다.

## 5. 원문 기록 안내 문구

Portfolio는 이전 블로그에 올렸던 기록을 옮긴 것이다. 이후 바뀐 내용이 반영되지 않았을 수 있다. 원문만 보여 주면 현재 이력처럼 읽힐 위험이 있으므로, `StaticPage`에 `notice` 자리를 두고 페이지 제목 아래에 안내 문구를 넣었다.

- 안내는 `<aside aria-label="안내">`로 감싸 보조 기기에서도 본문과 구분되게 했다.
- 원문 본문은 바꾸지 않는다. 안내는 페이지 틀이 붙이는 문구다.

이 자리는 **원문의 성격이 바뀌면 바로 고칠 수 있는 곳**이기도 하다. 원문을 수정하지 않고도 페이지가 무엇인지 알릴 수 있다.

## 6. 버린 선택지와 결정 이유

- **서버 리다이렉트**: 정적 export에서는 불가능하다(4.1).
- **원문을 고쳐 깔끔하게 만들기**: 버렸다. 원문 보존이 원칙이고, 오타와 옛 문체도 기록의 일부다.
- **프로필 이미지와 인사말 복원**: 이번 범위에서 뺐다. 원문에 있던 요소라도 사이트의 현재 공개 범위에 맞춰 판단할 일이라 결정 항목으로 남겼다(8절).
- **메뉴를 카테고리 줄에 합치기**: 두 줄로 나눴다. 사이트 메뉴와 카테고리는 역할이 다르고, 같은 줄에 두면 보조 기기에서 구분이 흐려진다.
- **stub 대신 `index.html`만 두기**: 구 주소 `.html`은 파일 자체가 있어야 열린다. `index.html`만으로는 `/about.html`이 404가 된다.

## 7. 검증

- [이 PR의 GitHub CI](https://github.com/kirkim/kirkim.github.io/actions/runs/51323130294) 정적 빌드 통과.
- PR #10~#12의 결합 검증에서 머지 충돌 없이 lint, 타입 검사, 테스트 27개, 정적 빌드가 통과했다.

아래는 **구현 작업자의 보고**다. 문서 작성 시점에 명령을 다시 돌리지는 않았다.

- 린트, 타입 검사 통과. **테스트 23개 통과.** 페이지 메뉴 순서, 주석 제거 세 경우, 숨긴 주석 비노출, 원문 보존, 구 주소 짝을 확인한다.
- 정적 빌드 통과. **글 stub 165개, 페이지 stub 2개**가 생성됐다.
- 전수 검사: stub 167개 모두 대상 `index.html`이 실제로 있고, canonical이 `https://kirkim.github.io` + 새 주소와 같고, 본문의 "여기" 링크가 새 주소와 같다. 글 stub의 안내 문구는 예전과 같다.
- **실패 경로 1 (중복 실행)**: 같은 `out/`에 스크립트를 한 번 더 돌리면 167건 모두 `EEXIST`로 막히고 종료 코드 1이 나온다.
- **실패 경로 2 (대상 누락)**: `out/` 복사본에서 `portfolio/index.html`을 지우고 돌리면 `대상 export 누락`이 보고되고 종료 코드 1이 나온다.
- 로컬 서버에서 `/about.html`, `/portfolio.html`, `/about/`, `/portfolio/`, `/`, 구 글 주소 `/c/2021/02/04/strlen.html`이 모두 200이다.
- 헤드리스 Chrome으로 `/about.html`, `/portfolio.html`을 열면 새 페이지로 넘어가고, 제목(h1)과 메뉴의 `aria-current`가 맞게 나온다.

<details>
<summary>펼쳐서 보기: 검증 방법 요약</summary>

```bash
cd web
npm run lint
npx tsc --noEmit
npm test                    # 23개
npm run build               # postbuild: gen-redirects → stub 165 + 2
node --experimental-strip-types scripts/gen-redirects.ts   # 같은 out/에서 재실행 → EEXIST, 종료 코드 1
```

- 전수 검사와 실패 경로 확인은 작업자가 별도 스크립트로 했다. 스크립트 자체는 이 저장소에 넣지 않았다.

</details>

**리뷰 결과**: 독립 리뷰에서 차단 사항이 없었으며 최종 diff와 결합 빌드에서 구 주소 이동 및 공개 페이지 경로가 유지되는 것을 확인했다.

## 8. 내가 결정할 것

1. **원문 오타와 옛 문체 유지.** 권장: 원문 보존 원칙을 지키고 그대로 둔다. 고치고 싶다면 원문을 바꾸는 별도 작업으로 한다.
2. **프로필 이미지와 인사말 복원 여부.** 권장: 이번에는 빼 둔다. 공개 범위를 정한 뒤 다시 본다.
3. **원문 기록 안내 문구의 문안.** 권장: 현재 문안을 유지한다. 페이지가 현재 이력으로 읽히지 않게 하는 것이 목적이다.
4. **주석 제거 규칙의 코드 블록 예외.** 권장: 원문에 `<!--`가 코드 예시로 나오는 사례가 생기면 그때 규칙을 다듬는다. 지금은 단순한 정규식을 유지한다.
