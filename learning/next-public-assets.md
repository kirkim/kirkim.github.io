# Next.js `public/`의 심볼릭 링크를 실제 파일로 바꾸는 이유

> 대상 독자: iOS/Unity 네이티브 개발 경험이 있고, 웹 정적 배포와 Git 내부 구조는 처음 다루는 사람.

## 한 줄 요약

Jekyll 원본 `assets/`를 가리키던 심볼릭 링크 26개를, 같은 blob과 mode를 가진 실제 파일 562개로 바꾼다. 이후 Next의 `public/`이 자산의 원본이다.

## 1. 경로가 곧 URL이다

Next.js는 `web/public/assets/img/a.png`를 `/assets/img/a.png`로 제공한다. 정적 export(`output: "export"`)는 `public/` 내용을 `web/out/`으로 복사한다. 옛 글이 `/assets/img/...`를 참조하므로 `public/assets/` 경로는 공개 URL 계약이다.

## 2. 무엇이 바뀌나

| 현재 HEAD | 변경 후 |
|---|---|
| 디렉터리 링크 1개 `web/public/assets/img` | 추적 파일 537개 |
| 파일 링크 25개 `web/public/assets/js_study/...` | 파일 25개 |

## 3. Git blob과 mode

링크 대상 원본의 blob을 재사용하므로 새 내용이 생기지 않는다. mode도 원본 값을 유지한다. `assets/img`에는 `100755` 파일이 있어 `100644`로 고정하면 실행 비트가 바뀐다.

## 4. Tradeoff

Git 저장소는 거의 늘지 않는다. 체크아웃은 원본과 사본 두 벌이 된다. 추적 파일 기준 중복 증가분은 약 86MB(`assets/img` 약 85.7MB + 링크 대상 데모 25개 약 0.7MB)다. 데모 디렉터리 전체 46개(약 3.1MB)는 계산에서 뺀다.

대가로 Windows 체크아웃이나 아티팩트 단계에서 링크가 깨지는 환경 문제가 사라진다. 사본은 원본이 바뀌어도 따라가지 않으므로, 원본과 동기화하지 않고 Next 사본을 원본으로 삼는다.

## 5. NFC와 NFD

`assets/img/swift/inheritance_protocol/스크린샷 2022-08-05 11.14.54.png`은 NFC 이름과 NFD 이름을 모두 가지며, 둘 다 같은 blob `856fec7c…`를 가리킨다. 현재 글에서 이 이미지를 실제로 참조하지 않는다. 그래도 두 이름을 모두 보존하는 이유는 공개 URL 계약 때문이다. 어느 한쪽을 지우면 그 이름으로 들어온 링크가 404가 된다.

경로 문자열은 Git에 저장된 바이트 그대로 옮긴다. macOS는 정규화를 흡수하지만 Linux는 두 이름을 다른 파일로 보므로, 정규화로 이름을 맞추면 안 된다.

## 6. 원본 Jekyll 유지와 제거

- Next의 `public/`이 앞으로 원본이다. 새 자산은 여기에 직접 추가한다.
- Jekyll 원본 `assets/`는 보존한다. 운영은 이미 Next가 서빙하며, Jekyll 원본 정리는 별도 작업으로 진행한다.
- 이 PR의 일회성 검사: 562개 경로와 blob·mode 전수 일치, 산출물 바이트 일치. 지속 gate가 아니다.

## 7. CI 검사

- **source symlink 부재**: 작업 트리의 `web/public/assets`에서 `find ... -type l`로 심볼릭 링크를 찾아, 하나라도 있으면 실패한다.
- **기존 export 계약**: `web/out/` 전체에 심볼릭 링크가 없는지, 이미지와 글 산출물이 존재하는지, `robots.txt`·RSS·`sitemap.xml`이 계약대로 있는지 확인한다. 개별 562 경로는 이 gate에서 전수 확인하지 않는다.
