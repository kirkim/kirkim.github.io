# 공유 카드(Open Graph·X) — 정적 블로그에 이미지 한 장 붙이기

> 대상 PR: `feat/open-graph-card` · 읽는 시간 5~7분

## 1. 무엇을 바꿨나

링크를 메신저·SNS에 붙여 넣으면 보이는 미리보기 카드를 만들었다.

| 항목 | 값 |
|---|---|
| 카드 이미지 | 공통 1200×630 PNG **한 장** (`app/opengraph-image.png`, alt는 `opengraph-image.alt.txt`) |
| 글별로 달라지는 것 | 제목·설명·절대 URL·카테고리·태그·날짜 |
| 바뀐 파일 | 글 `page.tsx`의 `generateMetadata`만, 나머지는 새 모듈 `lib/post-social-metadata.ts` |

글마다 이미지를 그리지 않는다. 링크 미리보기에서 사람이 먼저 읽는 것은 **제목과 설명**이고,
이미지는 "이 블로그 글"이라는 브랜드 신호면 충분하다.

## 2. Open Graph와 X 카드가 뭔가

공유 미리보기는 페이지 `<head>`의 meta 태그를 크롤러가 읽어서 만든다. 브라우저 화면에는 안 보인다.

```html
<meta property="og:title" content="[Swift] actor 간단한 활용법"/>
<meta property="og:image" content="https://kirkim.github.io/opengraph-image.png?..."/>
<meta name="twitter:card" content="summary_large_image"/>
```

- `og:*` — Open Graph. 카카오톡·Slack·Facebook·LinkedIn 등 대부분이 읽는다.
- `twitter:*` — X 전용. `twitter:card=summary_large_image`라야 큰 이미지 카드가 된다.
- **이미지 URL은 절대 URL이어야 한다.** 크롤러는 페이지 기준 상대 경로를 해석하지 않는다.
  root layout의 `metadataBase`(운영 주소)가 Next 메타데이터의 상대 경로를 절대 URL로 바꿔 준다.

## 3. 왜 파일 규칙(`opengraph-image.png`)인가

Next App Router는 `app/` 폴더에 `opengraph-image.png`를 두면 **그 세그먼트와 하위 전체**에
`og:image`·크기·타입·alt를 자동으로 붙인다. 고른 이유:

1. **root layout을 건드리지 않는다.** 여러 PR이 동시에 `layout.tsx`를 고치면 충돌이 잦다.
   파일을 하나 추가하는 것은 다른 PR과 겹치지 않는다.
2. **요청마다 생성하지 않는다.** `opengraph-image.tsx`(코드로 그리기)도 가능하지만, 이 사이트는
   `output: "export"` 정적 배포라 어차피 빌드 때 한 번 만들어진다. 그렇다면 이미 만든 PNG를
   그대로 두는 편이 단순하고, 빌드 시간·폰트 다운로드 같은 변수가 없다.
3. **캐시 무효화가 공짜다.** 출력 URL 끝에 내용 해시(`?opengraph-image.3hq…png`)가 붙는다.
   이미지를 바꾸면 URL이 달라져 SNS 크롤러 캐시를 덜 탄다.

이미지는 기존 브랜드에서 가져왔다: 헤더의 녹색 `K` 배지·사이트 색 토큰(`globals.css`)과
옛 블로그의 프로필 로고(`assets/img/me.png`). 폰트는 Next에 포함된 Geist(OFL)를 써서
한글 글리프가 필요 없도록 영문 문구만 넣었다.

## 4. 핵심 함정: 메타데이터는 **얕은 병합**

Next는 layout → page 순으로 메타데이터 객체를 합치는데, **최상위 키 단위로 덮어쓴다.**

```ts
// root (파일 규칙이 붙인 값)
openGraph: { images: [공통 PNG] }
// 글 page가 반환
openGraph: { title, description, type: "article" }
// 결과 → images가 사라진다!
openGraph: { title, description, type: "article" }
```

처음 구현에서 실제로 홈·About에는 `og:image`가 있는데 글 165편에는 없었다(빌드 출력으로 확인).
글 페이지가 `openGraph`를 반환하는 순간 부모의 `openGraph` 객체 전체가 교체되기 때문이다.

해결은 `generateMetadata`의 두 번째 인자 `parent`(`ResolvingMetadata`)다. 부모까지 해석된
메타데이터를 받아 이미지만 이어받는다.

```ts
export async function generateMetadata({ params }, parent: ResolvingMetadata) {
  const { openGraph } = await parent;          // 파일 규칙이 만든 이미지(해시 URL·크기·alt 포함)
  return postSocialMetadata(post, siteConfig, openGraph?.images);
}
```

`postSocialMetadata`는 이 이미지를 `openGraph.images`와 `twitter.images` **양쪽에 같은 값**으로
넣는다. 그래서 PNG 파일도 한 개, 공개 이미지 URL도 한 개다(`twitter-image.png`를 복제하지 않음).

같은 이유로 지키는 것:

- 글 메타데이터는 `alternates`·`verification`을 반환하지 않는다 → root의 Search Console
  확인 meta와 카테고리 페이지의 canonical이 그대로 남는다. (테스트로 고정)
- RSS 발견 링크는 원래부터 `alternates`가 아닌 `<link>`로 둔 이유가 같다(기존 layout 주석).

## 5. 글 주소 인코딩

`og:url`은 공유된 링크의 대표 주소다. 글 경로에는 한글·공백·`#`·`?`가 들어갈 수 있어,
본문 링크·RSS·검색이 이미 쓰는 `toExportHref`(세그먼트별 `encodeURIComponent` + 끝 `/`)를
재사용하고 `new URL(path, siteUrl)`로 합친다. `URL`은 이미 `%XX`인 부분을 다시 인코딩하지
않으므로 이중 인코딩이 생기지 않는다(`100%` → `100%25`는 한 번만).

## 6. 설명(description) 규칙

- 부제가 있으면 부제.
- 없으면 `카테고리 표시명 · 날짜` (예: `iOS · 2024-08-25`). 표시명은 화면과 같은
  `taxonomy.ts`의 `categoryTitle`을 쓴다. `article:section`도 같은 표시명.
- 날짜는 파일명의 `YYYY-MM-DD`만 쓴다. 시간대 정보를 지어내지 않기 위해서다.

## 7. 검증한 것

- 단위 테스트(`lib/post-social-metadata.test.ts`): 설명 폴백, 한글·공백·`#`·`?`·`%` 인코딩,
  OG·X 필드, 부모 이미지 재사용, canonical/verification 미반환.
- 빌드 출력 165편 전수: og/twitter 제목=본문 `h1`, 설명=meta description, `og:url` 경로=실제
  출력 폴더, `og:image`=`twitter:image`, 각 태그 1개씩, 고유 이미지 URL 1개.
- 정적 서버에서 이미지 URL이 `200 image/png`, 1200×630, 원본과 바이트 동일.

## 8. 남은 것

- 홈·About 등 글이 아닌 페이지는 `og:image`는 있지만 `twitter:card`가 없다. X는 이 경우
  `og:image`로 대체하지만 작은 카드일 수 있다. 필요하면 root에 `twitter.card`만 추가하는 후속 작업.
- 실제 SNS 미리보기는 배포 후 각 서비스의 카드 검사 도구로 확인해야 한다(로컬은 크롤러가 못 옴).
