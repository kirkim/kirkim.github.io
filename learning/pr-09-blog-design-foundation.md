# PR #9 — 저널형 아카이브 디자인 기반과 홈 화면

- PR: https://github.com/kirkim/kirkim.github.io/pull/9 · base `feat/next-migration` ← head `feat/blog-design-foundation`
- 구현 커밋: [`927d746`](https://github.com/kirkim/kirkim.github.io/commit/927d7468e7f826e086a32821c87755f88ee67fce) `[feat] 저널형 아카이브 디자인 기반과 홈 화면 구현` (base `0edee39` 대비 10개 파일, +303 / −64)
- 한 줄 요약: 색과 폰트를 "토큰"이라는 한 곳에 모으고, 모든 페이지가 같은 헤더·푸터를 쓰게 하며, 홈을 소개 + 최근 글 + 카테고리 사이드 구조로 바꾼다.

## 1. 이 PR이 필요한 이유

지금까지의 화면은 기능(목록, 페이지네이션, 복사 버튼, 목차)은 있었지만 색과 구조가 페이지마다 따로 놓여 있었다. 헤더와 푸터가 `layout.tsx`에 직접 쓰여 있었고, 색은 `zinc-500`, `zinc-200`처럼 컴포넌트 안에 흩어져 있었다. 다크 모드를 고치려면 파일마다 같은 색을 찾아 바꿔야 한다.

이번 PR은 디자인을 "나중에 바꿀 수 있는 구조"로 먼저 만든다. 새 디자인의 색은 CSS 변수의 라이트·다크 모드 값에서 관리하고, 홈은 사용자가 승인한 4번 방향(에디토리얼 저널 소개 + 지식 아카이브형 탐색)을 실제 글 데이터로 보여 준다.

## 2. 구조 결정

**데이터 흐름**

```
globals.css :root 변수 (원시 색·폰트)
        ↓  @theme inline 으로 Tailwind 유틸리티에 연결
bg-background · text-muted · border-line · text-accent …
        ↓  화면 컴포넌트가 의미 이름만 사용
SiteHeader · CategorySidebar · HomeIntro · PostList (서버 컴포넌트)
        ↑  문구는 lib/site-config.ts 의 siteConfig.home 에서 읽음
```

- **새 디자인의 색은 공통 토큰으로 관리한다.** `:root`에는 라이트 값, `prefers-color-scheme: dark` 블록에는 다크 값이 있다. `@theme inline`은 이 변수를 `bg-background`, `text-muted`, `border-line`, `text-accent`, `bg-accent-soft` 같은 유틸리티로 연결한다. 새로 디자인한 화면은 의미 기반 색 이름을 사용한다. 기존 글 상세·카테고리는 후속 PR에서 이 토큰으로 전환한다. ([`globals.css` 토큰 블록](https://github.com/kirkim/kirkim.github.io/blob/927d7468e7f826e086a32821c87755f88ee67fce/web/app/globals.css#L1-L50))
- **다크 모드는 OS 설정을 따른다.** 토글 버튼과 저장소가 없다. 정적 export 사이트이므로 클라이언트 JavaScript 없이 CSS 미디어 쿼리만으로 전환된다.
- **공통 화면은 서버 컴포넌트다.** `SiteHeader`, `CategorySidebar`, `HomeIntro`, `SiteFooter`에는 `"use client"`가 없다. 데이터는 `layout.tsx`와 `PostIndex.tsx`가 서버에서 가져와 props로 넘긴다.
- **기존 공통 layout을 활용한다.** `layout.tsx`의 헤더와 푸터를 각 컴포넌트로 분리해 후속 화면에서도 공통 디자인을 사용한다. 기존 `/category/...` 링크는 유지한다.
- **홈 문구는 설정에 모았다.** 제목·라벨·소개는 `siteConfig.home`에 있고, `HomeIntro`는 그리기만 한다. 기존 `title`, `description`, `lang`은 바뀌지 않았다.
- **목록의 데이터와 페이지 주소는 그대로다.** `getAllPosts`, `getPageItems`, `pageHref`는 이전 PR에서 쓰던 함수다. 1페이지는 홈(`/`), 2페이지부터 `/page/N`이라는 규칙도 유지된다.

**관례 평가.** Tailwind v4에서 제공하는 `@theme inline`을 통해 의미 기반 색상 유틸리티를 정의하는 방식이다. 다크 모드를 OS 설정에 맡긴 것은 정적 배포와 잘 맞는다. 다만 "토큰은 한 곳"이라는 약속은 화면 코드가 지킬 때만 성립한다(5절 참고).

## 3. 버린 선택지

- **수동 다크 모드 토글 (JavaScript + 저장소)**: 버튼, 저장소, 깜빡임 방지 스크립트가 필요하다. 이번 목적은 "색을 한 곳에서 관리"이므로 OS 설정 방식으로 충분하다고 판단했다. 기록에 별도의 검토 흔적은 없어서 이유는 **추정**이다.
- **화면 코드에 색을 직접 쓰는 방식**: 기존 카테고리 페이지와 글 상세가 이 방식이다(`zinc-500` 등). 바꾸기 쉽지만 다크 모드 수정이 파일마다 흩어진다. 이번 PR에서는 토큰을 도입하고, 기존 페이지 전환은 후속 PR로 미뤘다.
- **홈 문구를 컴포넌트 안에 쓰기**: 문구를 고칠 때 화면 코드를 읽어야 한다. 설정 객체로 빼면 사용자가 문안만 골라 고칠 수 있다.

## 4. 처음 나온 문법과 API

<details>
<summary>펼쳐서 보기: 처음 나온 문법</summary>

- **`@theme inline`**: Tailwind v4에서 CSS 변수를 유틸리티 이름(`--color-accent`)으로 등록하는 블록. `inline`은 값을 변수 참조 그대로 넣는다는 뜻이다. 다크 모드에서 `:root` 값이 바뀌면 유틸리티도 따라 바뀐다.
- **`@media (prefers-color-scheme: dark)`**: OS 설정에 따라 CSS 값을 나누는 미디어 쿼리.
- **`color-mix(in srgb, …)`**: 두 색을 비율로 섞는다. 강조색을 바탕에 옅게 깔 때 쓴다(`--accent-soft`).
- **`aria-current`**: 현재 위치를 보조 기술에 알린다. 여기서는 "모든 글" 항목을 강조한다.

</details>

## 5. 리뷰할 때 의심할 지점

1. **데스크톱에서 카테고리 링크가 두 번 보인다.** 헤더의 카테고리 줄([`SiteHeader.tsx` L31–L39](https://github.com/kirkim/kirkim.github.io/blob/927d7468e7f826e086a32821c87755f88ee67fce/web/app/_components/SiteHeader.tsx#L31-L39))은 모든 화면에 있고, 홈의 사이드([`CategorySidebar.tsx` L31–L33](https://github.com/kirkim/kirkim.github.io/blob/927d7468e7f826e086a32821c87755f88ee67fce/web/app/_components/CategorySidebar.tsx#L31-L33))는 `md` 이상에서 같은 링크를 다시 보여 준다. 랜드마크 `nav`가 두 개 생기고 같은 링크가 반복된다. 의도적인 선택이지만, 사이드를 줄이거나 헤더를 숨기는 결정은 사용자가 한다(7절).

2. **후속 화면의 테마 적용 범위.** 새 토큰은 [`globals.css` L12–L49](https://github.com/kirkim/kirkim.github.io/blob/927d7468e7f826e086a32821c87755f88ee67fce/web/app/globals.css#L12-L49)에서 정의한다. 기존 글 상세와 카테고리에는 `zinc-*` 클래스가 남아 있고, 일부 옛 글의 고정색 HTML은 다크 모드에서 대비가 낮다. 다음 디자인 PR에서 공통 토큰과 실제 글을 함께 확인한다.

3. **소개 영역이 글 탐색을 방해하는지.** [`PostIndex.tsx` L18–L45](https://github.com/kirkim/kirkim.github.io/blob/927d7468e7f826e086a32821c87755f88ee67fce/web/app/_components/PostIndex.tsx#L18-L45)에서 첫 페이지에만 소개를 표시하고, 2페이지부터는 바로 글 목록을 보여 준다. 실제 최근 글 링크와 반복 방문 시 탐색 속도를 확인한다.

## 6. 규칙 후보

- **화면 코드는 의미 토큰만 쓴다.** `bg-background`, `text-muted`처럼 이름으로 쓰고, `zinc-*`나 `#hex`를 새 컴포넌트에 직접 쓰지 않는다. 코드 블록의 고정 팔레트와 옛 글의 인라인 스타일은 현재 예외로 다룬다. 두 예외는 `globals.css` 주석에 적어 두었다.
- **실제 페이지가 있는 링크만 만든다.** 헤더 링크는 카테고리 페이지가 정적으로 만들어진 경우에만 추가한다. 검색·소개처럼 아직 없는 기능은 가짜 링크로 자리를 잡지 않는다.
- **모바일 주요 탐색 링크는 누르기 쉽게 배치한다.** 이번 헤더 링크는 높이 44px로 정했다.
- **사용자가 직접 조정할 사이트 소개와 브랜드 문구는 `siteConfig`에 모은다.**

## 7. 내가 결정할 것

**승인할 항목과 권장 방안**

1. **저널/아카이브 구성.** 권장: 현재 구성 승인. 홈 1페이지는 소개 + 최근 글, 2페이지부터는 "전체 글" 목록, 왼쪽에 카테고리 사이드. 시리즈와 검색은 후속.
2. **소개 문구.** 현재 문안은 실제 카테고리 구성에 맞춰 작성했다. 권장: 이 문안으로 두고, 바꾸고 싶으면 `siteConfig.home`의 세 값만 고친다.
3. **색과 폰트.** 권장: 승인. 라이트와 다크 모두 본문·보조 글자·강조색 대비가 4.5:1 이상이다. 폰트는 Geist에 한글이 없으므로 OS 한글 폰트로 넘어간다.
4. **데스크톱 중복 내비.** 권장: 이번에는 유지. 글 상세와 카테고리 페이지에서도 카테고리 이동이 필요하기 때문이다. 나중에 사이드를 "모든 글"만 남기거나 헤더 카테고리를 숨기는 방안을 고를 수 있다.
5. **카테고리 표기.** 지금은 폴더 이름 그대로(`c`, `42seoul`) 보인다. 권장: 이번에는 그대로 두고, 표시 이름 매핑은 카테고리 PR에서 정한다.

**범위 밖 (후속 PR)**: 옛 글 본문의 인라인 색은 다크 모드에서 대비가 낮다(예: `<h2 style="color:…">`). 카테고리 페이지와 글 상세는 아직 `zinc` 클래스와 `max-w-3xl` 폭을 쓰므로 헤더와 정렬이 맞지 않는다.

## 검증

최종 구현과 CI 검증에서 린트·타입 검사·테스트 9개·정적 빌드가 통과했다. Codex는 글 165편과 리다이렉트 stub 165개, 목차 링크 1,638개 중 깨진 링크 0, 코드 복사 버튼 914개를 확인했다. Chrome에서 320·390·1280px 폭과 라이트·다크 모드를 검사해 가로 넘침이 없었고, 모바일 헤더 대상은 44px이다. PR CI는 [run 50803330800](https://github.com/kirkim/kirkim.github.io/actions/runs/50803330800)에서 build가 통과했고(43초), deploy 단계는 건너뛰었다.

<details>
<summary>펼쳐서 보기: 검증 명령</summary>

```bash
cd web
npm ci --legacy-peer-deps
npm run lint
npx tsc --noEmit
npm test            # 테스트 9개
npm run build       # 정적 페이지 190개, redirect stub 165개
# 화면 검사: out/ 를 로컬 서버로 띄우고 320/390/1280 폭에서 scrollWidth == clientWidth 확인
# 대비: 라이트/다크 본문·보조·강조 색 조합을 WCAG 대비 공식으로 계산(4.5:1 이상)
```

</details>
