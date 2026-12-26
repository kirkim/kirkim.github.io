/**
 * 사이트 전역 설정 — Jekyll `_config.yml`의 title/description 같은 값을 모아 두는 곳.
 * 여러 화면에서 같은 문자열을 쓰게 될 때 이 모듈 하나만 고치면 된다.
 */
export interface SiteConfig {
  /** 브라우저 탭·검색 결과에 쓰이는 사이트 이름 */
  title: string;
  /** 기본 meta description */
  description: string;
  /** `<html lang>`에 들어가는 문서 언어 (BCP 47) */
  lang: string;
  /**
   * 운영 배포 주소(GitHub Pages 사용자 사이트, 루트 경로). canonical 등 절대 URL이 필요한
   * 메타데이터의 기준(`metadataBase`)으로 쓴다. 구 Jekyll `_config.yml`의 `url`과 같다.
   */
  url: string;
  /** 홈 1페이지 상단 소개 문구. 화면 코드를 건드리지 않고 문안만 고칠 수 있게 모아 둔다. */
  home: {
    /** 제목 위 작은 라벨 */
    eyebrow: string;
    /** 큰 제목. 첫 줄은 기본색, 둘째 줄은 강조색으로 표시한다. */
    headline: readonly [string, string];
    /** 제목 아래 한두 문장 소개 */
    intro: string;
  };
}

export const siteConfig = {
  title: "KirKim",
  description: "개발 공부 블로그",
  lang: "ko",
  url: "https://kirkim.github.io",
  home: {
    eyebrow: "DEV NOTES",
    headline: ["기록하고, 이해하고,", "다시 찾아보는."],
    intro:
      "C와 42서울 과제부터 JavaScript, iOS·Swift까지 공부하며 남긴 기술 기록입니다.",
  },
} as const satisfies SiteConfig;
