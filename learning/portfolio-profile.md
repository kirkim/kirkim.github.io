# 포트폴리오 페이지 — 원본, 빌드 산출물, 미리보기의 경계

페이지의 **원본은 Markdown 파일 하나**다. 빌드가 이 파일을 HTML로 바꿔 `out/`에 정적 파일로 쌓고, 배포와 미리보기는 그 결과만 읽는다.

## 빌드 흐름

```
web/content/pages/portfolio.md          ← 사람이 고치는 원본
  → App Router 로더 (fs로 읽기, front matter 분리)
  → HTML 문자열 (renderMarkdown)
  → out/portfolio/index.html              ← next build가 만드는 산출물
  → 로컬 미리보기 (out/을 정적 서버로 열기)
```

- 원본은 코드와 함께 커밋하는 리소스이고, `out/`은 Unity Player Build처럼 빌드할 때 생성하는 결과물이다. 문구를 바꿀 때는 Markdown을 편집하고 다시 빌드한다.
- `next.config.ts`의 `output: "export"` 설정 때문에 결과가 서버 없이 열리는 HTML 파일 묶음이 된다.

## 루트 Jekyll 원본

저장소 루트의 `portfolio.md`는 Jekyll 페이지의 원본이다. Next.js 페이지는 `web/content/pages/portfolio.md`를 읽는다.

## 미리보기

- `npm run dev`로 개발 서버를 실행하면 원본을 편집한 뒤 페이지를 바로 확인할 수 있다.
- `out/`을 정적 서버로 열면 배포에 사용하는 HTML과 같은 산출물을 확인할 수 있다.
