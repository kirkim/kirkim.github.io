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
}

export const siteConfig = {
  title: "KirKim",
  description: "개발 공부 블로그",
  lang: "ko",
} as const satisfies SiteConfig;
