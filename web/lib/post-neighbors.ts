/**
 * 글 상세 하단의 "이웃 글" 계산. 순서는 getAllPosts()가 이미 쓰는 최신순 정렬을 그대로 따른다
 * (여기서 다시 정렬하지 않는다 → 홈 목록·RSS·검색과 같은 순서).
 * - 최신순 배열에서 index+1 = 현재 글보다 오래된 글, index-1 = 더 최근 글
 * - 양 끝 글은 있는 쪽만, 대상이 없거나 글이 하나뿐이면 둘 다 null
 * lib/posts.ts(파일 시스템)에 의존하지 않도록 필요한 필드만 받는다(테스트 용이).
 */
import { toExportHref } from "./post-url.ts";

export interface NeighborSource {
  slugPath: string;
  title: string;
  date: string;
}

export interface PostNeighbor {
  title: string;
  date: string;
  /** 정적 export 기준 글 주소(`toExportHref` 결과) */
  href: string;
}

export interface PostNeighbors {
  older: PostNeighbor | null;
  newer: PostNeighbor | null;
}

function toNeighbor(p: NeighborSource | undefined): PostNeighbor | null {
  if (!p) return null;
  return { title: p.title, date: p.date, href: toExportHref(`/posts/${p.slugPath}`) };
}

/** `postsNewestFirst`는 최신순으로 정렬된 전체 글 목록(getAllPosts() 결과)이어야 한다. */
export function getPostNeighbors(
  postsNewestFirst: readonly NeighborSource[],
  slugPath: string,
): PostNeighbors {
  const i = postsNewestFirst.findIndex((p) => p.slugPath === slugPath);
  if (i < 0) return { older: null, newer: null };
  return {
    older: toNeighbor(postsNewestFirst[i + 1]),
    newer: i > 0 ? toNeighbor(postsNewestFirst[i - 1]) : null,
  };
}
