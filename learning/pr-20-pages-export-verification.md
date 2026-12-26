# PR #20 — Pages 업로드 전 sitemap·robots·RSS 검사

- PR: https://github.com/kirkim/kirkim.github.io/pull/20 · 커밋: [0fff4c6](https://github.com/kirkim/kirkim.github.io/commit/0fff4c6)
- 한 줄 요약: 정적 산출물(`out/`)을 GitHub Pages에 올리기 직전에, 검색엔진과 구독 리더가 읽는 sitemap·robots·RSS가 실제 파일을 가리키는지 Python 표준 라이브러리로 검사한다.

## 0. 먼저 알아둘 개념

- **sitemap.xml**: 검색엔진에 "이 주소들이 있다"고 알려 주는 목록이다. 각 `<loc>`은 실제로 열리는 페이지여야 한다.
- **robots.txt**: 크롤러에게 주는 안내 파일이다. `Sitemap:` 줄로 sitemap의 위치를 알린다.
- **RSS(`feed.xml`)**: 구독 리더가 읽는 XML이다. 각 `<item>`에는 글 주소인 `<link>`와 항목의 고유 ID인 `<guid>`가 있다.
- **GUID**: 구독 리더가 "이 글을 이미 읽었는가"를 판단하는 키다. 같은 값이 두 번 나오면 새 글을 놓치거나 글 하나가 사라진 것처럼 보일 수 있다.
- **왜 파일을 확인하나**: 소스의 주소가 문법적으로 맞아도, export 결과에 그 파일이 없으면 주소는 404다. XML이 올바른지보다 "이 URL이 export 파일로 열리는가"가 배포의 실제 기준이다.

## 1. 무엇이 바뀌었나 (파일 지도)

- `web/scripts/verify_export.py`: 검사 본체. 외부 패키지 없이 표준 라이브러리만 쓴다.
- `web/scripts/test_verify_export.py`: 검사 테스트. 정상 `out/` 하나와 깨뜨린 경우 15개, 모두 16개 테스트다.
- `.github/workflows/next-pages.yml`: 빌드 뒤에 테스트와 실제 `out/` 검사를 추가했다. 통과해야 artifact가 업로드된다.
- 기존 셸 검사(`index.html`, 이미지 실파일, symlink 없음)는 그대로 두었다.

## 2. 핵심 코드 읽기

- `url_to_file()`: 운영 주소 `https://kirkim.github.io/posts/x/`를 `out/posts/x/index.html`로 바꾼다. 운영 주소 밖의 주소, `?`나 `#`이 붙은 주소, `/`나 `.html`로 끝나지 않는 주소는 거부한다. `..`로 `out/` 밖을 가리키는 경우도 막는다.
- sitemap 검사: 루트가 sitemap 0.9의 `<urlset>`인지, 각 `<url>`에 `<loc>`이 정확히 하나 있는지, 중복 URL이 없는지, 각 주소의 파일이 있는지 본다.
- feed 검사: `<rss version="2.0">` 아래 `<channel>`이 하나 있고 `<item>`이 하나 이상 있어야 한다. 각 `<link>`는 `/posts/`로 시작하고 파일이 있어야 한다. `<guid>`는 중복만 본다.
- GUID 중복을 거르는 이유: 구 Jekyll 주소를 `guid`로 보존하는 것이 목적이다. 그래서 값이 맞는지는 보지 않고, 같은 값이 두 번 나오는 것만 막는다.
- 일부러 보지 않는 것: HTML 본문의 링크와 iframe, 이미지 개수. 이미지 개수는 macOS와 Linux의 한글 파일명 정규화(NFC·NFD) 차이 때문에 환경마다 다르게 셀 수 있다.
- 운영 주소는 Python 인자와 `lib/site-config.ts`의 `siteConfig.url` 두 곳에 있다. 둘이 어긋나면 모든 URL 검사가 실패한다.

## 3. 직접 확인하기

- `cd web && python3 -m unittest discover -s scripts -p "test_*.py"`: 16개 테스트가 모두 통과해야 한다. 이 워크트리에서 16개 통과를 확인했다.
- `npm run build` 후 `python3 scripts/verify_export.py out https://kirkim.github.io`: 이 워크트리의 `out/`에서 `통과: sitemap URL 171개, feed item 30개`를 확인했다.
- 테스트는 임시 폴더에 작은 `out/`을 만든 뒤 한 가지씩 깨뜨린다. 실제 블로그 전체를 쓰지 않으므로 빠르고 결과가 고정된다.

## 4. 리뷰할 때 의심할 지점

- 검사 기준은 "실제 파일이 있는가"다. 파일 개수나 글 내용은 보지 않는다. 그래서 글이 늘어도 코드는 그대로 동작하지만, 171과 30이라는 숫자는 지금 값이다.
- 실패 메시지는 처음 50건만 출력하고 나머지는 개수만 보여 준다.
- 운영 도메인을 바꾸면 Python 인자와 `site-config.ts`를 함께 바꿔야 한다. 워크플로 주석도 이 둘을 맞추라고 적어 두었다.

## 5. 남은 문제와 다음 작업

- 이 검사는 artifact 업로드 전 단계만 막는다. 실제 배포(`deploy` job)는 `master`와 `ENABLE_PAGES_DEPLOY=true`일 때만 실행된다.
- 검사는 export 파일 기준이다. 배포된 사이트에서 같은 주소가 열리는지는 배포 후에 따로 확인해야 한다.
