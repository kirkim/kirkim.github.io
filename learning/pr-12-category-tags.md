# PR #12 — 카테고리 하위 태그 탐색과 정적 목록

- PR: https://github.com/kirkim/kirkim.github.io/pull/12
- 구현 커밋: [`7d377c8`](https://github.com/kirkim/kirkim.github.io/commit/7d377c8bf55d1eef8ac524f086bddae74f94e729) `[feat] 카테고리 하위 태그별 탐색과 정적 목록`
- 한 줄 요약: 글의 `tags`를 카테고리 안에서만 묶어 `/category/<카테고리>/<태그>` 주소의 정적 목록을 만든다. 태그 slug가 카테고리마다 다른 뜻일 수 있어서 주소도 카테고리 아래에 둔다.

> 읽는 시간: 약 5~10분. 개념 설명은 접기 안에 있다.

## 1. 이 PR이 필요한 이유

이관 후 카테고리 목록(`/category/<카테고리>`)은 있었지만, 카테고리 안에서 **세부 주제로 좁혀 보는 길이 없었다**. 예를 들어 한 카테고리에 글이 수십 편 있으면, 독자는 페이지를 넘기면서 찾아야 했다.

구 Jekyll 사이트는 태그 페이지가 있었다. 이 PR은 그 기능을 옮기되, 다음 두 가지 조건을 지켰다.

1. **태그는 카테고리 안에서만 의미가 있다.** 같은 slug(`etc`)가 C 카테고리의 태그이면서 ETC 카테고리 자체이기도 하다. 전역 태그 목록으로 만들면 두 뜻이 섞인다.
2. **가짜 링크를 만들지 않는다.** 정의 파일에 있지만 글이 한 편도 없는 태그로 가는 링크는 만들지 않는다. 목록에 무엇이 있는지는 실제 글이 정한다.

## 2. 구조 결정

관련 코드 [`taxonomy.ts`](https://github.com/kirkim/kirkim.github.io/blob/7d377c8bf55d1eef8ac524f086bddae74f94e729/web/lib/taxonomy.ts), [`category-pages.ts`](https://github.com/kirkim/kirkim.github.io/blob/7d377c8bf55d1eef8ac524f086bddae74f94e729/web/lib/category-pages.ts), [`category-tag-nav.tsx`](https://github.com/kirkim/kirkim.github.io/blob/7d377c8bf55d1eef8ac524f086bddae74f94e729/web/app/category/%5Bcategory%5D/category-tag-nav.tsx), [`page.tsx`](https://github.com/kirkim/kirkim.github.io/blob/7d377c8bf55d1eef8ac524f086bddae74f94e729/web/app/category/%5Bcategory%5D/%5Btag%5D/page.tsx).

### 2.1 데이터 흐름

```
글 front matter  tags: [swift]            (slug만 있음)
        ↓
lib/taxonomy.ts (순수 함수, fs 없음)
  - CATEGORY_META, TAG_META : 표시명과 순서 (구 Jekyll 정의에서 옮김)
  - buildCategoryTags(posts, category) : 실제 글로 태그 목록 집계
  - categoryTagHref / categoryTagCanonicalPath : 주소
        ↓
lib/category-pages.ts (서버 전용: posts.ts가 fs로 글을 읽음)
  - categoryTagParams() : 정적 경로 목록
  - categoryTagPagedParams() : 2페이지 이후 정적 경로
  - resolveCategoryTagListing() : 주소 세그먼트 → 목록
        ↓
app/category/[category]/[tag]/page.tsx             ← 1페이지
app/category/[category]/[tag]/page/[page]/page.tsx ← 2페이지 이후
app/category/[category]/category-tag-nav.tsx       ← 칩 탐색 (서버 컴포넌트)
app/category/[category]/category-listing.tsx       ← 제목·칩·목록 틀 (카테고리와 태그가 공유)
```

### 2.2 주소

| 주소 | 화면 |
|---|---|
| `/category/c` | C 카테고리 전체 (기존) |
| `/category/c/etc` | C 카테고리 안의 `etc` 태그 (신규) |
| `/category/c/etc/page/2` | 그 태그의 2페이지 (신규) |
| `/category/etc` | ETC 카테고리 전체 (기존, 태그와 무관) |

같은 `etc`라도 `/category/c/etc`와 `/category/etc`가 다른 목록이다. 그래서 태그 주소에는 카테고리 세그먼트가 반드시 있다.

### 2.3 칩 탐색과 레이아웃 재사용

카테고리 독립 목록은 PR #9의 `PostListPanel`(제목, 글 수, 목록, 페이지 이동)을 그대로 쓴다. 이번에 추가한 것은 **제목 줄과 목록 사이에 끼우는 자리**(`beforeList`) 하나다.

- 홈은 이 자리를 쓰지 않는다. 그래서 홈 첫 화면과 `/page/N`은 출력이 전과 같다.
- 카테고리 목록과 태그 목록이 같은 `CategoryListing`을 쓴다. 차이는 `tag` prop이 있는지뿐이다.

칩은 "전체"(카테고리 목록으로 가는 링크)와 글이 있는 태그들이다. 각 칩에는 글 수를 붙였다.

홈의 사이드바와 모바일 탭에는 태그를 넣지 않았다. 홈에서는 "카테고리를 고르면 가운데 목록만 바뀐다"는 규칙을 지켜야 하는데, 태그 링크는 다른 독립 페이지로 가므로 그 규칙을 깬다. 그래서 홈에서는 가운데 목록 위에 **다른 화면으로 가는 링크 하나**만 두었다(`category-tags-link.tsx`).

## 3. 핵심 결정

### 3.1 태그 주소를 카테고리 아래에 둔다

Jekyll도 같은 방식으로 걸러 썼다. 태그 페이지 템플릿이 `site.tags[slug]`에서 글을 가져온 뒤 `categories`로 한 번 더 거른다. 이 PR도 같은 원리를 주소에 옮겼다.

- 태그 목록 1페이지: `/category/<카테고리>/<태그>`
- 2페이지부터: `/category/<카테고리>/<태그>/page/N`
- canonical은 **자기 자신**이다. 태그 목록은 이 주소 하나뿐이라 다른 대표 주소가 없다. 끝 슬래시를 붙이는 규칙도 기존 목록과 같다.

### 3.2 `page`라는 태그는 만들지 않는다 (예약어)

`/category/<카테고리>/page/N`은 카테고리 페이지네이션 주소다. 이 주소에서 `page`는 **정적 세그먼트**고, `[tag]`는 **동적 세그먼트**다.

<details>
<summary>펼쳐서 보기: 정적 세그먼트가 동적 세그먼트를 이기는 규칙</summary>

- Next.js의 App Router는 같은 위치에 정적 경로와 동적 경로가 있으면 **정적 경로를 먼저 맞춘다**.
- 그래서 `page`라는 slug의 태그가 있으면, `/category/c/page`는 태그 목록에 닿지 못한다. 태그 목록이 가려진다.
- 이 PR은 `RESERVED_TAG_SLUGS = {"page"}`로 그 태그를 **만들지 않는다**. 글이 `tags: [page]`를 가져도 집계에서 뺀다.
- 테스트가 이 예외를 고정한다(빈 값과 `page`는 집계에서 빠진다).

</details>

### 3.3 글이 있는 태그만 링크로 만든다

`buildCategoryTags`는 **실제 글**에서 집계한다. 정의 파일(`TAG_META`)은 표시명과 순서만 준다.

- 정의가 있어도 글이 0편이면 목록에 없다. 빈 태그 링크가 생기지 않는다.
- 정의가 없어도 글이 있으면 slug 그대로 목록 맨 뒤에 붙는다. 링크는 깨지지 않는다.
- 한 글에 같은 태그가 두 번 적혀 있어도 한 번만 센다(`new Set(p.tags)`).

정의가 빠진 태그가 생기면 `TAG_META`에 한 줄을 추가하면 된다. 주소는 바뀌지 않는다.

### 3.4 순수 함수와 서버 모듈을 나눈다

- `taxonomy.ts`: `node:fs`를 import하지 않는다. 테스트, 클라이언트, 서버 어디서나 쓸 수 있다.
- `category-pages.ts`: `posts.ts`를 거쳐 파일을 읽는다. 서버 전용이다.

이 규칙은 PR #9의 `category-href.ts`와 같다. 주소 함수는 순수 파일에 두고, 파일 시스템 접근은 서버 전용 파일에만 둔다.

## 4. 정적 경로: 여러 동적 세그먼트

### 4.1 문제

`output: "export"`이므로 `[category]`와 `[tag]`의 조합을 빌드 때 전부 나열해야 한다. `generateStaticParams`가 이 목록을 만든다.

처음 떠오르는 방법은 상위 `[category]/page.tsx`에서 `generateStaticParams`를 만들고, 하위 페이지가 그 `category` 값을 받는 것이다. 하지만 작업자가 설치된 Next 문서를 확인한 결과, **상위 페이지는 레이아웃이 아니므로 자기 params를 아래 세그먼트로 넘기지 않는다**.

### 4.2 선택: 아래에서 위로(bottom-up)

그래서 하위 라우트 두 개가 **자기 조합을 직접 나열**한다.

```ts
// category/[category]/[tag]/page.tsx
export function generateStaticParams() {
  return categoryTagParams();   // [{ category, tag }, ...]: 글이 있는 태그 전부
}
```

```ts
// category/[category]/[tag]/page/[page]/page.tsx
// 태그마다 2페이지부터 필요한 만큼 나열한다.
categoryTagPagedParams();   // [{ category, tag, page }, ...]
```

<details>
<summary>펼쳐서 보기: 빈 배열은 export를 깬다</summary>

- `output: "export"`는 `generateStaticParams`가 **빈 배열을 돌려주면 빌드 오류**를 낸다.
- 2페이지 이상인 태그가 하나도 없으면 `categoryTagPagedParams()`가 빈 목록이 된다. 그때는 자리표시 값 하나(`EMPTY_PAGE_PLACEHOLDER`)를 넘기고, 실제 페이지에서는 `notFound()`로 처리한다.
- PR #9의 카테고리 페이지네이션이 같은 방식을 쓴다. 이 PR은 그 규칙을 그대로 따랐다.

</details>

### 4.3 `dynamicParams = false`

두 라우트 모두 `dynamicParams = false`를 둔다. 나열하지 않은 주소는 **빌드된 파일이 없어 호스트의 404가 된다**. 런타임에 임의의 태그 주소를 만들어 내지 않는다는 뜻이다.

## 5. 해석 함수와 canonical

`resolveCategoryTagListing(rawCategory, rawTag, rawPage, minPage)`는 주소의 세 조각을 받아 목록 데이터를 돌려준다. 다음 경우에는 `null`을 돌려주고, 페이지가 `notFound()`를 호출한다.

- 그 카테고리에 그 태그의 글이 없다.
- 페이지 번호가 범위 밖이다.
- `minPage` 조건을 어긴다(1페이지 전용 라우트에서 2페이지 요청).

canonical은 `categoryTagCanonicalPath(category, tag, page)`가 만든다. 페이지 번호 규칙은 PR #9의 `pageHref`를 그대로 쓰므로, 1페이지는 `/…/<태그>/`이고 2페이지부터 `/…/page/N/`이다.

<details>
<summary>펼쳐서 보기: 같은 목록을 두 주소에 두지 않는 이유</summary>

- 카테고리 목록은 `/archive/<이름>`과 `/category/<이름>` 두 주소에 있어서 canonical로 대표 주소를 정했다(PR #9).
- 태그 목록은 `/category/<카테고리>/<태그>` 하나뿐이다. 홈에서는 링크만 있고 같은 목록을 다시 그리지 않는다.
- 그래서 canonical은 자기 자신을 가리킨다. 이것이 맞는 상태다.

</details>

## 6. 칩의 접근성과 모바일 폭

### 6.1 `aria-current="true"`

칩의 선택 표시는 `aria-current="true"`다. 같은 묶음 안에서 하나를 고른 상태를 뜻하며, 2페이지 이후에도 같은 태그를 보고 있으므로 "지금 이 페이지"를 뜻하는 `"page"`는 맞지 않는다. 홈 사이드바와 같은 규칙이다.

### 6.2 칩 줄 가로 스크롤과 `sr-only`

좁은 화면에서 칩은 한 줄 가로 스크롤이다. 작업 중 **모바일 페이지 전체가 가로로 넓어지는** 문제가 있었다. 작업자가 390px 모바일 화면을 에뮬레이션해 측정하니, 칩이 많은 카테고리 페이지(42seoul)의 문서 폭이 869px까지 늘어났다.

원인은 칩 안의 **화면낭독기 전용 글자**(`sr-only`)였다.

- `sr-only`는 `position: absolute`로 숨긴다.
- `position: absolute`는 **가장 가까운 positioned 조상**을 기준으로 놓인다.
- 칩 줄은 `overflow-x-auto`지만 `position`이 없어서, 글자가 칩 줄을 벗어나 문서 기준으로 놓였다. 그 결과 문서 폭이 늘었다.

해결은 `nav`에 `relative`를 주는 것이다. 이제 절대 위치 글자는 `nav`를 기준으로 놓이고, 칩 줄 안에서만 스크롤된다.

<details>
<summary>펼쳐서 보기: absolute 위치의 기준</summary>

- `position: absolute` 요소는 가장 가까운 `position`이 `static`이 아닌 조상을 기준으로 놓인다. 그런 조상이 없으면 문서(초기 블록)가 기준이다.
- `overflow: auto`는 스크롤을 가두지만, 그 자체가 `position`을 만들지는 않는다. 그래서 스크롤 상자 안의 absolute 자식은 상자를 벗어나 문서 기준으로 놓일 수 있다.
- 규칙: 스크롤 상자 안에 absolute 자식이 있으면 상자에 `relative`를 함께 준다.

</details>

작업자가 측정한 결과, 칩과 진입 링크의 높이는 44px이다. 터치 대상은 최소 44px를 지킨다.

## 7. 버린 선택지

- **홈 사이드바에 태그 목록 넣기**: 버렸다. 태그는 다른 페이지로 간다. 사이드에 섞으면 "가운데 목록만 바뀐다"는 규칙이 깨진다.
- **쿼리로 태그 필터링(`?tag=swift`)**: 버렸다. 정적 export에서 쿼리 값마다 HTML을 만들 수 없다. 경로 세그먼트가 목록마다 파일을 만든다.
- **전역 태그 목록**: 버렸다. `etc`처럼 같은 slug가 카테고리마다 다른 뜻이므로 카테고리 아래에 둔다.
- **정의 파일에 있는 태그를 모두 링크로**: 버렸다. 빈 태그 링크가 생긴다.

## 8. 검증

- [이 PR의 GitHub CI](https://github.com/kirkim/kirkim.github.io/actions/runs/51323171093) 정적 빌드 통과.
- PR #10~#12의 결합 검증에서 머지 충돌 없이 lint, 타입 검사, 테스트 27개, 정적 빌드가 통과했다.

아래는 **구현 작업자의 보고**다. 문서 작성 시점에 명령을 다시 돌리지는 않았다.

- 린트, 타입 검사 통과. **테스트 22개 통과.** 표시명, 태그 집계와 순서, 예약어 제외, 태그 주소와 canonical을 확인한다.
- 정적 빌드 통과. 태그 목록 1페이지는 **20개**, 2페이지 이후는 **8개**가 생성됐다. 2페이지 이후는 한 태그(`swift`)에서 2·3페이지, 나머지 여섯 태그에서 각 2페이지다. 그 이상의 페이지는 없다.
- 각 태그의 모든 페이지에 나온 글을 합치면 **165편**이고, 중복과 누락이 없다.
- 페이지마다 글 수, "글 N편" 문구, canonical, 선택된 칩이 맞다.
- 생성된 HTML 417개의 내부 링크 **3,625개 중 깨진 링크 0개**.
- 글의 옛 주소 stub 165개가 그대로 있다.
- 기존 `/category/<c>/`, `/category/<c>/page/N`, `/archive/...`는 그대로 동작한다. 홈 `/`와 `/page/2`에는 태그 UI가 들어가지 않았다.
- 모바일 390px에서 모든 화면의 폭이 390px이다(수정 후). 칩 줄만 안에서 스크롤된다.

<details>
<summary>펼쳐서 보기: 검증 방법 요약</summary>

```bash
cd web
npm ci --legacy-peer-deps
npm run lint
npx tsc --noEmit
npm test                  # 22개
npm run build             # 정적 export
# out/ 검증: 태그 목록 HTML 수, 편수 합계 165, 내부 링크 깨짐 0, 구 주소 stub 165
# 브라우저: 헤드리스 Chrome으로 390px과 1280px을 열어 scrollWidth와 칩·링크 높이 측정
```

- 작업자는 Claude in Chrome 도구가 없어서 시스템 Chrome을 헤드리스로 띄우고 DevTools 프로토콜로 측정했다. 검증 스크립트는 이 저장소에 넣지 않았다.

</details>

**리뷰 결과**: 리뷰어 세션은 차단 사항을 찾지 못했다. 칩 개수와 실제 목록의 편수가 맞고, `page` 예약어와 라우트가 충돌하지 않는다고 봤다. 지적은 긴 `nav`의 `className`을 줄 나누기로 정리하라는 한 가지(nit)였다.

## 9. 남은 문제와 후속 작업

- **구 `/tag/<이름>/` 주소 리다이렉트는 이 커밋에 없다.** Jekyll의 태그 주소는 `/tag/:name/` 규칙이다. 새 주소와 겹치지는 않지만(`out/tag/`가 없다), 옛 주소에서 새 주소로 보내는 stub는 아직 없다. 필요하면 파일명을 `(카테고리, 태그 slug)`로 바꾸는 매핑을 만든 뒤 stub를 만든다. 이것은 PR #11의 `writeStub` 검사를 그대로 쓸 수 있다.
- **카테고리 표시명이 화면마다 다르다.** 상단 헤더와 홈 사이드바는 아직 slug(`ios`, `42seoul`)를 그대로 보여 준다. 카테고리 목록 제목은 `categoryTitle()`로 `iOS`처럼 표시명을 쓴다. 헤더와 사이드바도 같은 함수를 쓰면 맞출 수 있다. 다른 작업 범위라 이번에는 건드리지 않았다.
- **같은 이름의 태그 제목.** `ios` 카테고리의 `ios` 태그는 `<title>`이 "iOS · iOS · KirKim"으로 겹쳐 보인다. 데이터 그대로의 결과라 버그는 아니다. 문구를 조정할지 결정이 필요하다.
- **정의 없는 태그는 slug로 보인다.** 새 글이 정의되지 않은 태그를 달면 slug가 그대로 표시되고 목록 맨 뒤에 붙는다. 링크는 깨지지 않는다.

## 10. 내가 결정할 것

1. **구 `/tag/` 주소 stub 20개 추가 여부.** 권장: 후속 PR로 추가한다. 옛 태그 주소의 유입이 있는지 먼저 확인한 뒤 결정해도 된다.
2. **헤더와 홈 사이드바의 카테고리 표시명.** 권장: `categoryTitle()`을 쓰도록 맞춘다. 화면 사이 표기가 달라지지 않게 한다.
3. **`ios` 태그 제목 중복 문구.** 권장: 그대로 둔다. 같은 이름이 제목에 두 번 나오는 것은 데이터 구조상 자연스럽다.
