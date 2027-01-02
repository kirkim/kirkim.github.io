/**
 * 글 상세의 공유 카드(Open Graph·X) 메타데이터.
 *
 * 카드 이미지는 글마다 만들지 않는다. `app/opengraph-image.png` 파일 규칙이 root 세그먼트에
 * 공통 이미지 한 장(크기·alt·캐시 해시가 붙은 절대 URL)을 붙이고, 여기서는 글별로 달라지는
 * 제목·설명·주소를 채운다. X 카드도 PNG를 복제하지 않고 같은 이미지 주소를 쓴다.
 *
 * Next의 메타데이터 병합은 얕은 병합이다. 글 페이지가 `openGraph`·`twitter` 객체를 반환하면
 * 부모의 같은 키는 객체째 교체되어 파일 규칙 이미지도 함께 사라진다(빌드 출력으로 확인).
 * 그래서 호출하는 쪽이 부모 메타데이터(`ResolvingMetadata`)의 OG 이미지를 넘기고, 이를
 * `og:image`와 `twitter:image` 양쪽에 그대로 다시 싣는다.
 * 반대로 root의 `metadataBase`·`verification`처럼 이 객체에 없는 키는 그대로 남는다.
 */
import type { Metadata } from "next";
import { toExportHref } from "./post-url.ts";
import { categoryTitle } from "./taxonomy.ts";

/** 메타데이터에 필요한 글 필드만 받는다(테스트에서 Post 전체를 만들지 않도록). */
export interface SocialPost {
  slugPath: string;
  title: string;
  subtitle: string;
  category: string;
  date: string;
  tags: readonly string[];
}

export interface SocialSite {
  /** 사이트 이름(og:site_name) */
  title: string;
  /** 운영 주소. 끝 `/` 유무와 무관하게 동작한다. */
  url: string;
}

/**
 * 부제가 없는 글(대부분의 옛 글)은 "카테고리 표시명 · 날짜"를 설명으로 쓴다.
 * 표시명은 화면과 같은 `categoryTitle`(정의가 없으면 slug 그대로)을 쓴다.
 */
export function postDescription(post: SocialPost): string {
  return post.subtitle || `${categoryTitle(post.category)} · ${post.date}`;
}

/**
 * 글의 공유용 절대 URL. 세그먼트별 인코딩은 `toExportHref`(본문 링크·RSS·검색과 같은 규칙)에
 * 맡기고, `URL`로 사이트 주소와 합친다. `URL`은 이미 `%XX`인 부분을 다시 인코딩하지 않는다.
 */
export function postAbsoluteUrl(slugPath: string, siteUrl: string): string {
  return new URL(toExportHref(`/posts/${slugPath}`), siteUrl).href;
}

/**
 * 부모에서 이어받을 공유 이미지. 해석된(resolved) 부모의 `openGraph.images`를 그대로 받는다.
 * 원소는 `{ url, width, height, alt, type }` 객체라 X의 이미지 설명 형식과도 호환된다.
 */
export type SharedImages = NonNullable<Metadata["openGraph"]>["images"];

export function postSocialMetadata(
  post: SocialPost,
  site: SocialSite,
  images?: SharedImages,
): Metadata {
  const description = postDescription(post);
  return {
    title: `${post.title} · ${site.title}`,
    description,
    openGraph: {
      type: "article",
      title: post.title,
      description,
      url: postAbsoluteUrl(post.slugPath, site.url),
      siteName: site.title,
      locale: "ko_KR",
      // 파일명 날짜(YYYY-MM-DD). 시간대를 지어내지 않도록 날짜만 쓴다.
      publishedTime: post.date,
      section: categoryTitle(post.category),
      tags: [...post.tags],
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      ...(images ? { images } : {}),
    },
  };
}
