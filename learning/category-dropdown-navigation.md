# 상단 카테고리 2계층 드롭다운

> 읽는 시간 약 7분. 상단 카테고리 줄에서 상위 카테고리(예: iOS)를 누르면 "iOS 전체 글"과 하위 태그(Swift, iOS)가 드롭다운으로 열리게 했다. 주소 체계(`/category/<카테고리>`, `/category/<카테고리>/<태그>`)는 그대로다.

## 1. 무엇이 바뀌었나

| 파일 | 역할 |
|---|---|
| `lib/taxonomy.ts` `buildCategoryMenu()` | 카테고리 → 표시명·글 수·주소·하위 태그 목록. 순수 함수라 테스트 가능 |
| `app/layout.tsx` | 서버에서 메뉴 데이터를 한 번 만들어 헤더에 넘김 |
| `app/_components/CategoryMenu.tsx` (신규, 클라이언트) | 드롭다운 동작: 열기/닫기, 위치 계산, 키보드 |
| `SiteHeader.tsx` | 기존 카테고리 링크 줄을 `CategoryMenu`로 교체 |
| 사이드바·탭·글 목록·글 메타·검색 결과·홈 카테고리 제목 | slug(`ios`) 대신 `categoryTitle()` 표시명(`iOS`) 사용 |

**왜 서버에서 데이터를 만들까?** 글 목록은 `node:fs`로 읽는다. 클라이언트 컴포넌트는 브라우저 번들에 들어가므로 파일 시스템 코드를 import할 수 없다. 그래서 서버(빌드 시점)에서 "직렬화 가능한 평범한 객체"까지 만들어 props로 넘기고, 클라이언트는 열림 상태만 다룬다. RSC(React Server Components)의 기본 분업이다.

## 2. 왜 "메뉴"가 아니라 "Disclosure"인가

WAI-ARIA에는 비슷해 보이는 패턴이 두 가지 있다.

- **Menu / Menubar** (`role="menu"`, `menuitem`): 데스크톱 앱의 "파일·편집" 메뉴. 이 역할을 붙이면 화살표 키 이동, 타입어헤드 같은 **앱 메뉴 키보드 규약을 약속**하게 된다. 구현이 무겁고, 약속을 안 지키면 보조기기 사용자가 더 헷갈린다.
- **Disclosure Navigation** (APG "Disclosure Navigation Menu"): 버튼(`aria-expanded`)이 바로 뒤의 **평범한 링크 목록**을 보였다 숨긴다. Tab/Shift+Tab, Enter만으로 충분하다.

사이트 내비게이션은 "페이지로 이동하는 링크 묶음"이라 후자가 맞다. 그래서:

- 상위 카테고리는 링크가 아니라 `<button aria-expanded aria-controls>` (링크면서 토글이면 "누르면 이동하나, 열리나?"가 모호하다. 대신 패널 첫 줄에 "iOS 전체 글" 링크를 둔다)
- 패널은 `<ul><li><a>` 그대로. 현재 위치는 `aria-current`
- 하위 태그가 없는 카테고리는 버튼 대신 바로 링크

## 3. 핵심 난제: 가로 스크롤 안의 드롭다운

카테고리 줄은 좁은 화면에서 넘치므로 `overflow-x: auto`다. 여기서 CSS의 함정이 있다.

> `overflow-x`를 `visible` 외 값으로 주면 `overflow-y`도 자동으로 `auto`가 된다(명세상 한쪽만 visible일 수 없다).

그래서 버튼 아래에 `position: absolute` 패널을 두면 **스크롤 영역 안에 갇혀 잘린다.**

### 첫 시도와 그 문제

패널을 스크롤 영역(`ul`) 밖, nav 끝에 하나만 두면 잘림은 사라진다. 하지만 **DOM 순서 = Tab 순서**다. 순서가 "C 버튼 → 42Seoul 버튼 → … → 패널"이 되어, C를 열고 Tab을 누르면 하위 링크가 아니라 다음 상위 버튼으로 간다. 키보드 사용자는 패널에 닿기 어렵다.

### 최종 해법: DOM은 버튼 바로 뒤, 화면 배치만 `position: fixed`

```tsx
<li>
  <button aria-expanded={expanded} aria-controls={panelId}>iOS ▾</button>
  {expanded && <div id={panelId} className="fixed" style={{ top, left, width }}>…링크…</div>}
</li>
```

- **Tab 순서**: 버튼 → 하위 링크 → 다음 버튼. Shift+Tab도 자연스럽다. 포커스를 코드로 옮기거나 가두지 않는다(포커스 함정 없음).
- **잘림 회피**: `overflow`는 `position: fixed` 자손을 자르지 않는다(기준이 뷰포트이기 때문). 단, 조상에 `transform`·`filter`·`contain`이 있으면 그 조상이 기준이 되어 다시 갇히므로 헤더에는 그런 속성을 두지 않는다.
- **위치 계산**: 연 순간 `getBoundingClientRect()`로 버튼 위치를 재고, 헤더 폭 안(좌우 20px)에 들어오도록 `left`를 clamp, 너비는 `min(240px, 헤더폭-40px)`. 320px 화면에서도 패널이 화면을 넘지 않는다.
- fixed는 스크롤해도 따라오지 않으므로, 열려 있는 동안 `scroll`(capture로 카테고리 줄 가로 스크롤까지)과 `resize`를 구독해 위치를 다시 잰다.

> 참고: CSS Anchor Positioning(`anchor-name`, `position-anchor`)이 이 문제를 CSS만으로 푸는 표준이지만 브라우저 지원이 아직 고르지 않아 JS 계산을 택했다.

## 4. 닫힘 규칙

| 상황 | 처리 |
|---|---|
| 다른 상위 버튼 열기 | 상태가 `openSlug` 하나뿐이라 자동으로 하나만 열림 |
| Escape | 닫고 **열었던 그 버튼**으로 포커스 복귀(포커스가 사라지지 않게) |
| 포커스가 열린 항목(버튼+패널, 같은 `li`) 밖으로 | `focusout`의 `relatedTarget`으로 판정해 닫음. Tab으로 다음 버튼에 가도 닫힘 |
| 바깥 클릭/탭 | `document`의 `pointerdown` 구독. Safari는 버튼 클릭 시 포커스를 주지 않아 blur만으로는 부족하다 |
| 링크 선택 | 링크 `onClick`에서 닫음. 뒤로 가기 등 주소 변경은 렌더 중 `pathname` 비교로 닫음 |

### useEffect를 한 번만 쓴 이유

이 프로젝트는 `useEffect`를 린트로 기본 금지한다. "주소가 바뀌면 닫기"는 effect 없이 **렌더 중 이전 값과 비교해 상태를 조정**하는 React 권장 패턴으로 처리했다.

```tsx
const [prevPath, setPrevPath] = useState(pathname);
if (prevPath !== pathname) { setPrevPath(pathname); setOpen(null); }
```

반면 `document`의 클릭·스크롤 이벤트 구독은 React 바깥 시스템(DOM)과의 동기화라 effect가 정당한 경우다. 열려 있을 때만 구독하고 사유 주석과 함께 규칙을 한 줄 해제했다.

## 5. 표시명 재사용

글 front matter에는 slug(`ios`, `42seoul`)만 있다. 표시명(`iOS`, `42Seoul`)은 `lib/taxonomy.ts`의 `categoryTitle()`/`tagTitle()` 한 곳에 있다. 이번에 헤더 드롭다운뿐 아니라 홈 사이드바·모바일 탭, 글 목록·글 상단 메타·meta description, 홈 카테고리 제목, 검색 결과에서도 같은 함수를 쓰게 했다. 화면마다 "ios"/"iOS"가 섞이던 불일치가 사라지고, 이름을 바꿀 땐 한 곳만 고치면 된다. URL은 여전히 slug라 주소는 바뀌지 않는다.

## 6. 검증

- 단위 테스트 72/72 (`buildCategoryMenu` 1건 추가), ESLint, `tsc`, 정적 빌드(글 stub 165, 목록 stub 36)
- Chrome 1280: 키보드 Enter/Space 열기 → Tab 첫 링크 → Shift+Tab 버튼 복귀, 마지막 링크 Tab → 다음 버튼(이전 패널 닫힘), 패널 안 Escape → 원래 버튼, 마지막 카테고리에서 Tab으로 메뉴 밖 이동 시 닫힘, 클릭 전환·바깥 클릭·하위 태그 선택 이동 및 `aria-current`
- 320/390(같은 출처 iframe): 5개 카테고리 모두 패널이 좌우 20px 안, 문서 가로 넘침 0, 링크 높이 44px, 패널이 위에 그려짐, 320에서 키보드 흐름 동일
- 콘솔 오류 0
