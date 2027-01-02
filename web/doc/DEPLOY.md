# 배포 (GitHub Pages, 정적 export)

## 현재 상태

- 운영 사이트는 **Next.js 정적 export**다. Pages의 Build and deployment Source는 **GitHub Actions**(`build_type: workflow`)이고, 게시는 `.github/workflows/next-pages.yml`의 `deploy` 잡이 한다.
- `deploy` 잡 조건: `github.ref == 'refs/heads/master' && vars.ENABLE_PAGES_DEPLOY == 'true'`. 변수는 현재 `true`다.
- Jekyll 사이트는 더 이상 라이브가 아니다. Jekyll 소스는 Git 롤백 ref `rollback/jekyll`(커밋 `b1c6392`)에 남아 있으며, 이 ref는 삭제하지 않는다.
- CI는 PR, `master` push, 수동 실행에서 빌드·검증·Pages artifact 업로드를 수행한다. 배포는 위 조건을 만족할 때만 일어난다.
- Pages 설정 화면의 브랜치 표시(`master` /)는 과거 legacy 설정의 잔여값일 수 있으므로, 배포 소스는 **Source 항목**으로 확인한다.
- **확인 기록 (2027-01-02)**: Codex가 GitHub API와 운영 25개 스모크로 Source=workflow, status=built, `ENABLE_PAGES_DEPLOY=true`, master `8a72343`의 최종 run `53287801622` 성공을 확인했다.
- **master 반영 전 체크**: Source=workflow, 변수 `ENABLE_PAGES_DEPLOY=true`, 최근 master deploy 성공 run을 다시 확인한 뒤 머지한다.

## 로컬 빌드/검증

Node.js 22를 사용한다.

```bash
cd web
npm ci --legacy-peer-deps
npm run build          # next build(export) → out/, 이어서 postbuild로 구 URL stub 생성
python3 -m http.server 5055 --directory out   # http://localhost:5055
```

- 홈/글: `/`, `/posts/<category>/<...>/`
- 구 URL 리다이렉트: 예) `/c/2021/02/17/filefunc(1).html` → `/posts/c/inout/filefunc(1)/` (meta refresh + canonical stub, `out/` 안의 실제 파일)
- 사이트 주소는 `web/lib/site-config.ts`의 `siteConfig.url`(`https://kirkim.github.io`)과 같게 유지한다. CI의 sitemap/robots/RSS 검사도 이 주소를 쓴다.

## 배포 전환 기록 (Jekyll → Next)

현재 상태가 전환 후 상태다. 재전환이 필요할 때만 아래를 따른다. 운영 승인 후에만 수행한다.

1. 통합 브랜치(`feat/next-migration`)를 `master`로 머지한다.
2. **Settings → Pages → Build and deployment → Source**를 `GitHub Actions`로 둔다.
3. **Settings → Secrets and variables → Actions → Variables**에서 `ENABLE_PAGES_DEPLOY = true`로 둔다.
4. `master`에 push하거나 **Actions → Next.js → GitHub Pages → Run workflow**(대상 브랜치 `master`)를 실행하면 `deploy` 잡이 `web/out`을 게시한다.
5. 게시 후 운영 주소의 홈, 글 상세, 구 URL stub, `/sitemap.xml`, `/feed.xml`, 이미지 경로가 응답하는지 확인한다.

### 롤백 (Jekyll으로 되돌리기)

운영 승인 후에만 수행한다.

1. **먼저** Variables의 `ENABLE_PAGES_DEPLOY`를 `false`로 바꾼다. 이후 새 `master` 실행이 Next 사이트를 다시 게시하지 않도록 막는다.
2. **Actions에서 실행 중(in progress/queued)인 Pages deployment가 없는지 확인한다.** 변수는 이미 시작된 run을 멈추지 않으므로, 진행 중인 run이 끝난 뒤 Source를 바꾼다.
3. **Settings → Pages → Build and deployment → Source**를 `Deploy from a branch`로 바꾸고, Branch는 `rollback/jekyll`, 폴더는 `/`로 선택해 저장한다. `rollback/jekyll` 루트에는 Jekyll 소스(`_config.yml`, `index.html`, `Gemfile`)가 있다.
4. 게시가 끝나면 운영 주소가 Jekyll 사이트를 응답하는지 확인한다.
5. `rollback/jekyll` 브랜치와 `b1c6392` 커밋은 삭제하거나 force push로 덮어쓰지 않는다.

`ENABLE_PAGES_DEPLOY=false`는 앞으로의 배포만 막는다. 이미 게시된 사이트는 그대로 남으므로 롤백이 아니다. 실제로 옛 사이트로 되돌리려면 위 3번의 Source 변경이 필요하다.

## 자산 경로 (public/assets)

- **Next 운영 자산의 원본은 `web/public/assets/`다.** Next는 `public/`을 사이트 루트로 서빙하므로 `web/public/assets/img/...`는 공개 URL `/assets/img/...`가 된다. 이 경로는 공개 URL 계약이므로 옮기거나 이름을 바꾸지 않는다.
- `web/public/assets/` 아래에는 심볼릭 링크가 없어야 한다. 과거 링크 26개(`img` 디렉터리 링크 1개, `js_study` 파일 링크 25개)는 PR #31에서 Git blob과 mode를 유지한 실제 파일로 바꿨고, 결과는 추적 파일 562개(`img` 537개, `js_study` 25개)다. CI의 `Verify public/assets source` 단계가 심볼릭 링크 재발을 막고, 정적 export의 `out/assets/img`가 비어 있지 않은지 확인한다.
- 이 PR에서 루트 Jekyll 소스와 루트 `assets/img`, `assets/js_study`를 삭제했다. 삭제 전 내용은 롤백 ref `rollback/jekyll`(`b1c6392`)에 보존된다. Next 쪽 자산은 루트와 동기화하지 않는다.
- 루트 `assets/js_study`의 공개 25개와 비공개 나머지 21개, `storage`, `browserconfig.xml`(공개 운영에 이미 없음)은 `rollback/jekyll`에 그대로 남아 있다.
- **파일명 NFC/NFD**: `web/public/assets/img/swift/inheritance_protocol/`에는 같은 blob(`856fec7c…`)을 가리키는 파일명 두 개가 있다. 하나는 NFD, 하나는 NFC 형태(`스크린샷 2022-08-05 11.14.54.png`)다. 두 경로를 모두 Git에 보존하며, 한쪽을 지우면 그 이름으로 들어온 링크가 404가 된다.
  - macOS 로컬 체크아웃은 두 이름을 한 파일로 합쳐 **536개**로 보이고, Git과 Linux(CI)는 **537개**로 집계된다. 검증 기준은 Git과 CI다.
  - 정규화로 파일명을 한쪽으로 맞추지 않는다. Git에 저장된 바이트 그대로 둔다.

## 이전 주소와 변하지 않는 경로

- **이전 주소 stub**: 구 Jekyll URL(예: `/c/2021/02/17/filefunc(1).html`, 태그 `/tag/<이름>/`, 홈 페이지네이션 `/page-N/`, `/about.html`, `/search.html`)은 `postbuild`(`web/scripts/gen-redirects.ts`)가 `out/` 아래 같은 경로에 stub HTML로 만든다. stub는 meta refresh와 canonical을 가진다. 대상 파일이 없거나 경로가 겹치면 빌드가 실패한다.
- **변하지 않는 경로**: `/assets/img/...`, `/assets/js_study/...`, `/ads.txt`, `/sellers.json`, Search Console 확인 파일(`google87dfc2bdd7c17fe1.html`), `/robots.txt`(`Sitemap: https://kirkim.github.io/sitemap.xml`), `/sitemap.xml`, `/feed.xml`.
- sitemap `<loc>`은 글뿐 아니라 About, Portfolio, 검색, 카테고리 등 공개 페이지를 포함하며, 각 주소가 `out/`의 실제 HTML 파일로 열려야 한다. RSS `<link>`는 글 상세 HTML로 열려야 한다. `scripts/verify_export.py`가 배포 전에 이 대상을 검사한다.

## 알려진 리스크 / 확인 필요

- **구 URL 날짜**: Jekyll URL 날짜는 front matter `date(+0900)`의 **UTC 날짜** 기준(파일명 KST와 하루 차이 가능). 라이브 sitemap과 165/165 일치 확인됨. 표시용 `date`는 파일명(KST)을 유지한다.
