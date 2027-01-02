# 배포 (GitHub Pages, 정적 export)

## 현재 상태 (중요)

- GitHub Pages는 **legacy 모드**로 운영 중: **Source = Deploy from a branch, `master` /** → 즉 **기존 Jekyll 사이트가 라이브**다.
- 이 Next 앱은 `web/`에 있고, `output: 'export'`로 `web/out/`에 정적 사이트를 만든다.
- CI 워크플로(`.github/workflows/next-pages.yml`)는 PR/`master` push/수동 실행 시 **빌드 + Pages artifact 업로드까지 항상 수행**(검증)한다. **실제 배포(deploy)는 `master` 브랜치이면서 변수 `ENABLE_PAGES_DEPLOY=true`일 때만** 수행 → 그 전까지 라이브 Jekyll과 안전하게 공존.

## 로컬 빌드/검증

Node.js 22를 사용한다.

```bash
cd web
npm ci --legacy-peer-deps
npm run build          # next build(export) → out/, 이어서 postbuild로 구 URL stub 생성
python3 -m http.server 5055 --directory out   # http://localhost:5055
```

- 홈/글: `/`, `/posts/<category>/<...>/`
- 구 URL 리다이렉트: 예) `/c/2021/02/17/filefunc(1).html` → `/posts/c/inout/filefunc(1)/` (meta refresh)

## 배포로 전환하는 절차 (Jekyll → Next 교체)

> 아래를 **의도적으로** 수행하기 전까지 라이브 사이트는 바뀌지 않는다.

1. 운영 전환이 승인되면 통합 브랜치(`feat/next-migration`)를 `master`로 머지.
2. GitHub 저장소 **Settings → Pages → Build and deployment → Source**를 **`GitHub Actions`** 로 변경.
   (이 순간부터 legacy 브랜치 서빙이 중단되고 Actions 배포가 소스가 된다.)
3. 저장소 **Settings → Secrets and variables → Actions → Variables**에 `ENABLE_PAGES_DEPLOY = true` 추가.
4. 이후 **`master`에 push**되거나 **Actions 탭에서 `Run workflow`(workflow_dispatch)** 실행 시 `deploy` 잡이 `web/out`을 Pages에 게시한다. (deploy 조건: `github.ref == refs/heads/master && ENABLE_PAGES_DEPLOY == 'true'`)

### 롤백 / 중지

- **`ENABLE_PAGES_DEPLOY=false`는 "추가 배포 중지"일 뿐, 롤백이 아니다** — 이미 게시된 사이트는 그대로 유지된다.
- **Jekyll로 롤백**하려면 Jekyll 소스가 남은 브랜치를 Pages의 게시 소스로 선택하고 배포 완료를 확인한다.

## 알려진 리스크 / 확인 필요

- **운영 자산 원본**: Next 운영 자산의 원본은 `web/public/assets/` 하위다. 이 PR에서 `web/public/assets/` 아래 심볼릭 링크 26개(`img` 디렉터리 링크 1개, `js_study` 파일 링크 25개)를 Git blob·mode를 유지한 실제 파일로 바꾼다. 루트 `assets/img`와 `assets/js_study`는 Jekyll 호환과 후속 제거를 위해 당분간 유지하며, Next 쪽 변경은 루트에 반영하지 않는다(영구 동기화 없음). Jekyll 제거 시 루트 쪽을 삭제한다. CI는 `web/public/assets`에 심볼릭 링크가 없는지 검사하고, 정적 export의 `out/assets/img`가 비어 있지 않은지 확인한다.
- **파일명 NFC/NFD (유니코드 정규화)**: 한글/악센트 이미지 파일명 1건이 macOS에서는 NFC/NFD가 같은 경로로 합쳐져 **로컬 536개**, **Git/Linux(CI)는 537개**로 집계된다. 글 본문이 특정 정규화로 이미지를 참조할 경우 Linux/Pages에서 경로 불일치로 404가 날 수 있다. → **배포 후 해당 이미지 렌더 확인 필요.** (근본 해결: 파일명/참조를 한 정규화로 통일)
- **구 URL 날짜**: Jekyll URL 날짜는 front matter `date(+0900)`의 **UTC 날짜** 기준(파일명 KST와 하루 차이 가능). 라이브 sitemap과 **165/165 일치** 확인됨. 표시용 `date`는 파일명(KST) 유지.
