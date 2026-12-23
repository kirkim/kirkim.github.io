# PR #13 — 정적 sitemap.xml과 robots.txt

- PR: https://github.com/kirkim/kirkim.github.io/pull/13
- 구현 커밋: [`788ca97`](https://github.com/kirkim/kirkim.github.io/commit/788ca971c2a8ac4fe271538055147a35be939875) `[feat] 정적 sitemap과 robots 파일 생성`
- 한 줄 요약: 검색엔진에게 "색인할 페이지 목록"(`sitemap.xml`)과 "크롤러 규칙"(`robots.txt`)을 빌드 때 파일로 만든다. 목록에는 **자기 자신이 대표 주소인 페이지만** 넣는다.

> 읽는 시간: 약 5~10분. 개념 설명은 접기 안에 있다.

## 1. 이 PR이 필요한 이유

검색엔진은 링크를 따라 페이지를 찾는다. 그런데 이 사이트는 같은 글이 여러 주소로 열린다.

- 글 상세: `/posts/<카테고리>/<slug>/`
- 카테고리 목록: `/category/<이름>/`과 `/archive/<이름>/` 두 주소
- 페이지네이션: `/page/2/`, `/category/<이름>/page/2/` …
- 구 Jekyll 주소: `/ios/2024/08/24/use_actor.html` (이동용 stub 페이지)

주소가 많다고 색인이 나빠지지는 않는다. 하지만 **어느 주소가 대표인지**가 흐리면 검색엔진이 같은 내용을 여러 번 세거나 엉뚱한 주소를 검색 결과에 올릴 수 있다. sitemap은 "이 주소들이 정식 주소다"라고 알려 주는 목록이다. robots.txt는 크롤러에게 접근 규칙과 sitemap의 위치를 알린다.

이 PR은 두 파일을 Next.js의 **메타데이터 라우트**(`app/sitemap.ts`, `app/robots.ts`)로 만든다. 파일을 손으로 관리하지 않고, 글 목록이 바뀌면 빌드 때 다시 만들어진다.

## 2. 구조

```
글 파일(fs)  →  lib/posts.ts  →  app/sitemap.ts  ──┐
카테고리     →  getCategories ─┘                  ├→ lib/sitemap.ts (순수 함수) → out/sitemap.xml

siteConfig.url → app/robots.ts → lib/sitemap.ts(absoluteUrl) → out/robots.txt
```

- `lib/sitemap.ts`: 파일을 직접 읽지 않는다. 글 목록과 카테고리 목록을 **인자로 받아** 주소를 만든다. 그래서 테스트에서 가짜 데이터로 검증할 수 있다. 이 구조는 PR #12의 `taxonomy.ts`와 같은 원칙이다.
- `app/sitemap.ts`: 실데이터(`getAllPosts`, `getCategories`)를 넘기는 얇은 껍데기다.
- `app/robots.ts`: 규칙은 두 줄이다. 아무것도 막지 않고 sitemap 위치만 알린다.

## 3. 핵심 결정

### 3.1 포함 기준: "자기 자신이 대표 주소인 페이지"

sitemap에 넣는 것은 세 종류다.

| 포함 | 개수 | 이유 |
|---|---|---|
| 홈 `/` | 1 | 사이트의 시작점 |
| 카테고리 목록 1페이지 `/category/<이름>/` | 5 | 같은 목록의 대표 주소(canonical) |
| 글 상세 `/posts/<slug>/` | 165 | 글 하나가 하나의 대표 주소 |

합계는 **171개**다. 빌드 결과(`out/sitemap.xml`)에서 `<loc>`을 세어 확인했다.

기준은 한 문장이다. **"이 주소를 열면 그 페이지가 자기 자신을 가리키는가?"** 답이 yes인 주소만 넣는다.

### 3.2 빼는 것 1: `/archive/...`

카테고리 목록은 `/archive/<이름>`과 `/category/<이름>` 두 주소에서 열린다. PR #9에서 `/category/...`를 대표 주소로 정했다. 그러므로 `/archive/...`를 sitemap에 넣으면 **같은 목록이 두 번** 들어간다.

### 3.3 빼는 것 2: 2페이지 이후 목록

`/page/N/`(홈)과 `/category/<이름>/page/N/`은 넣지 않는다. 이유는 두 가지다.

1. **고유한 본문이 없다.** 목록 페이지는 글 묶음을 보여 줄 뿐이다.
2. **내용이 계속 바뀐다.** 새 글이 올라오면 2페이지의 내용이 한 칸씩 밀린다. 검색엔진이 같은 주소의 내용이 바뀌는 것을 반복해서 봐야 한다.

이 페이지들은 1페이지의 번호 링크로 충분히 발견된다. 그래서 sitemap에서 뺐다.

<details>
<summary>펼쳐서 보기: 페이지네이션 링크가 있는데 왜 sitemap에 또 넣지 않는가</summary>

- sitemap은 "발견을 돕는 목록"이지 "전체 주소록"이 아니다.
- 검색엔진은 1페이지에서 `다음 페이지` 링크를 따라 2페이지 이후를 찾는다.
- 글 상세 165개는 각각 어떤 목록에서든 링크로 연결돼 있으므로, 목록 페이지를 sitemap에 넣을 필요가 없다.

</details>

### 3.4 빼는 것 3: 구 `.html` stub와 404

구 Jekyll 주소(`*.html`)는 새 주소로 보내는 **이동용 페이지**다. 색인 대상이 아니다. 404와 `_empty` 자리표시 경로도 마찬가지로 뺀다.

### 3.5 `lastmod`를 넣지 않는다

sitemap에는 페이지마다 "마지막으로 바뀐 날짜"(`lastmod`)를 넣을 수 있다. 이 PR은 넣지 않았다.

- 글 front matter에는 **발행일 `date`만 있고 수정일 필드가 없다**(165개 전수 확인).
- 발행일을 `lastmod`로 쓰면 "그 뒤로 바뀌지 않았다"는 **잘못된 신호**가 된다.
- 파일 수정 시각이나 git 날짜는 이관할 때 한꺼번에 바뀌어서 쓸모가 없다.

정확하지 않은 날짜보다 **날짜가 없는 편이 낫다**. 수정일이 정말 필요해지면 front matter에 필드를 새로 도입하는 작업을 따로 해야 한다.

### 3.6 `changefreq`와 `priority`도 넣지 않는다

두 값은 sitemap 표준에 있지만, 주요 검색엔진이 무시한다. 넣어도 효과가 없으니 생략했다.

### 3.7 robots.txt는 아무것도 막지 않는다

```ts
rules: { userAgent: "*", allow: "/" },
sitemap: absoluteUrl(siteConfig.url, "/sitemap.xml"),
```

직관과 반대처럼 보이지만, `/archive/`나 구 `.html` stub을 `Disallow`로 막으면 **크롤러가 그 페이지를 읽지 못한다**. 그러면 그 페이지에 적힌 canonical 표시와 이동 안내도 전달되지 않는다. 막는 것이 아니라 **대표 주소를 알려 주는 것**이 정리 신호를 보내는 방법이다.

<details>
<summary>펼쳐서 보기: Disallow와 canonical의 관계</summary>

- `Disallow`는 크롤러가 페이지를 **가져오지 않게** 한다.
- canonical과 `noindex`, 리다이렉트는 **페이지를 가져와야** 읽을 수 있다.
- 그래서 "중복 페이지는 막는다"가 항상 좋은 전략은 아니다. 막으면 정리 신호도 같이 사라진다.

</details>

## 4. 정적 export에서 메타데이터 라우트 만들기

이 사이트는 `output: "export"`로 빌드한다. 서버가 요청 때 페이지를 만드는 것이 아니라, 빌드 때 모든 파일을 `out/`에 쓴다. 그래서 `sitemap.ts`와 `robots.ts`도 **빌드 시 한 번 실행되는 정적 파일**이어야 한다.

두 파일 모두 이 줄을 둔다.

```ts
export const dynamic = "force-static";
```

이 줄이 없으면 정적 export 빌드가 실패한다. 작업자가 실제로 빌드를 돌려 실패를 확인했고, 설치된 Next 문서(static-exports 가이드)에도 같은 요구가 적혀 있다.

<details>
<summary>펼쳐서 보기: 왜 "정적 파일"이어야 하는가</summary>

- `output: "export"`는 서버 실행 환경이 없는 호스팅(GitHub Pages 등)에 맞춘 방식이다.
- 실행 중에 함수를 호출할 서버가 없으므로, 모든 주소와 파일을 빌드 시점에 미리 나열해야 한다.
- `force-static`은 "이 라우트는 빌드 때 한 번 만들고 끝낸다"는 명시다. 메타데이터 라우트의 기본 동작을 여기서 고정한다.

</details>

## 5. URL 인코딩과 XML 특수문자

글 주소에는 한글과 공백, 특수문자가 들어갈 수 있다. 테스트 데이터에도 `c/a b#c?d&e`와 `js/한글`을 넣었다.

- 주소는 **세그먼트 단위로 인코딩**한다. 예: `한글` → `%ED%95%9C%EA%B8%80`, `#`은 `%23`.
- 기존 `toExportHref`와 `categoryCanonicalPath`를 그대로 쓴다. 새로 인코딩 규칙을 만들지 않았다.
- Next는 sitemap의 `<loc>` 안을 **escape하지 않는다**(작업자가 Next 내부 코드에서 확인). 그래서 인코딩된 URL에 `&`, `<`, `>`, `"`가 남지 않도록 설계했고, 테스트 `buildSitemap`이 이 성질을 고정한다.

이 설계의 핵심은 **"Next가 안 해 주는 escape를 우리가 미리 한다"**이다.

## 6. 검증

[이 PR의 GitHub CI](https://github.com/kirkim/kirkim.github.io/actions/runs/51325238655) 통과. PR #10~#15를 합친 임시 검증에서 머지 충돌 없이 린트, 타입 검사, 테스트 51개, 정적 빌드가 통과했다.

이 문서를 쓰면서 작업 트리의 빌드 산출물을 다시 확인했다. 명령은 다시 돌리지 않았고 `out/` 파일을 읽었다.

- `out/sitemap.xml`의 `<loc>` 개수: **171개**
- `out/robots.txt` 내용: `User-Agent: *`, `Allow: /`, `Sitemap: https://kirkim.github.io/sitemap.xml`
- 테스트 개수: 기존 테스트 **18개** + 이 PR의 **5개** = **23개**

구현 작업자의 보고는 다음과 같다(문서 작성 시점에 재실행하지 않음).

- lint, `tsc --noEmit`, 테스트 23/23, `next build` 통과.
- `out/sitemap.xml`을 XML로 파싱해 확인: URL 171개 모두 서로 다름, `<loc>` 외의 태그 없음, 모두 끝 슬래시가 있음, 모두 `out/`에 실제 파일이 있음.
- 기존 구 `.html` stub 165개가 그대로 생성됨.
- 로컬 서버에서 `robots.txt`와 `sitemap.xml`이 200으로 열림.

리뷰 세션은 `out/sitemap.xml`을 다시 실측했다. **중복 0, 특수문자 0, `.html`·`/archive/`·`/page/` 0**이었다. 차단 사항은 없었다.

## 7. 버린 선택지

- **글 발행일을 `lastmod`로 넣기**: 버렸다. 잘못된 "변경 없음" 신호가 된다.
- **2페이지 이후 목록 포함**: 버렸다. 내용이 계속 밀려서 색인에 노이즈가 된다. 넣기로 하면 기존 `getPagedSegments`를 재사용해 몇 줄만 추가하면 된다.
- **`/archive/` 포함**: 버렸다. 같은 목록이 두 번 들어간다.
- **robots.txt에서 `/archive/` 막기**: 버렸다. 막으면 canonical 신호가 전달되지 않는다.
- **`changefreq`와 `priority` 넣기**: 버렸다. 주요 검색엔진이 무시한다.

## 8. 남은 문제와 후속 작업

- **PR #11과 #12가 머지되면 sitemap 대상을 넓혀야 한다.** 구현 작업자의 제안은 다음과 같다. 두 경우 모두 `sitemapPaths`에 한 줄씩 더하고 테스트를 늘리면 된다.
  - #11: `/about/`, `/portfolio/` 추가. 복원된 `.html` stub는 리다이렉트라서 넣지 않는다.
  - #12: 카테고리 하위 태그 목록의 첫 페이지 추가. 태그 목록의 canonical은 자기 자신이므로 기존 기준에 맞는다. 다만 포함 여부는 한 번 확인해야 한다.
- **루트의 Jekyll `sitemap.xml`과 `robots.txt`는 아직 저장소에 남아 있다.** 배포 워크플로는 `web/out`만 올리므로 지금은 충돌이 없다. 운영 전환 때 Next 산출물로 바뀌는지 확인해야 한다.
- **글 상세 페이지에는 명시적인 canonical 태그가 없다.** 자기 자신을 가리키는 것으로 취급된다. 이 PR의 범위 밖이다.

## 9. 내가 결정할 것

1. **수정일(`lastmod`) 도입 여부.** 권장: 지금은 넣지 않는다. 필요해질 때 front matter에 수정일 필드를 따로 만든다.
2. **2페이지 이후 목록 포함 여부.** 권장: 넣지 않는다. 1페이지 링크로 충분히 발견된다.
3. **#11·#12 머지 뒤 sitemap 확장.** 권장: 두 PR이 머지된 뒤 별도 작은 PR로 추가한다.
