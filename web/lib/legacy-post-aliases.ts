/**
 * 카테고리가 바뀌기 전의 구 Jekyll 글 주소 → 현재 글(slugPath) 명시 별칭.
 *
 * 구 Jekyll 주소는 `/<categories>/<UTC 날짜>/<제목 파일명>.html`이라 front matter의
 * `categories`를 바꾸면 주소도 바뀐다. 아래 12개는 카테고리 변경 전 주소가 옛 글 본문에
 * 링크로 남아 있던 것들이다(본문 링크 42개). 현재 Jekyll 사이트에서도 이 주소는 404다.
 *
 * 매핑 근거(저장소 이력으로 확인):
 * - python 6개: `670900c`(2023-06-15)에서 `_posts/python/basic/` → `_posts/etc/languages/`로
 *   옮기며 `categories: python` → `etc`. 제목·front matter `date`는 그대로다.
 * - swift 6개: `6ef2aba`(2023-07-17)에서 `categories: swift` → `ios`. 제목·`date`는 그대로다.
 * 구 주소의 날짜는 현재 oldPath와 같은 UTC 규칙(posts.ts utcYmd)으로 계산한 값과 일치한다.
 *
 * 자동 추론(예: 파일명만 같으면 연결) 대신 표로 두는 이유: 같은 파일명(basic1 등)이 다른
 * 카테고리에도 있어, 이력으로 확인한 것만 연결해야 엉뚱한 글로 보내지 않는다.
 */

export interface LegacyPostAlias {
  /** 카테고리 변경 전 구 Jekyll 주소 */
  source: string;
  /** 현재 글의 slugPath (content/posts 기준) */
  slugPath: string;
}

export const LEGACY_POST_ALIASES: readonly LegacyPostAlias[] = [
  // 670900c: categories python → etc
  { source: "/python/2021/03/14/basic1.html", slugPath: "etc/languages/basic1" },
  { source: "/python/2021/03/15/basic2.html", slugPath: "etc/languages/basic2" },
  { source: "/python/2021/03/16/basic3.html", slugPath: "etc/languages/basic3" },
  { source: "/python/2021/03/16/basic4.html", slugPath: "etc/languages/basic4" },
  { source: "/python/2021/03/17/basic5.html", slugPath: "etc/languages/basic5" },
  { source: "/python/2021/03/18/basic6.html", slugPath: "etc/languages/basic6" },
  // 6ef2aba: categories swift → ios
  { source: "/swift/2021/11/15/viewwillapear.html", slugPath: "ios/swift/viewwillapear" },
  {
    source: "/swift/2022/01/09/delegate_notification.html",
    slugPath: "ios/swift/delegate_notification",
  },
  { source: "/swift/2022/01/17/getWebData.html", slugPath: "ios/swift/getWebData" },
  { source: "/swift/2022/01/19/getWebData2.html", slugPath: "ios/swift/getWebData2" },
  {
    source: "/swift/2022/08/05/inheritance_protocol.html",
    slugPath: "ios/swift/inheritance_protocol",
  },
  { source: "/swift/2022/08/09/error_handling.html", slugPath: "ios/swift/error_handling" },
];

/**
 * 별칭을 getRedirects()와 같은 `{source, destination}` 모양으로 바꾼다.
 * 대상 글이 없거나, 별칭이 어떤 글의 현재 구 주소(oldPath)와 겹치거나, 별칭끼리 중복되면 throw.
 * (조용히 건너뛰면 링크가 다시 죽은 채로 빌드가 통과하므로 빌드를 멈춘다.)
 */
export function legacyPostAliasRedirects(
  posts: readonly { slugPath: string; oldPath: string }[],
  aliases: readonly LegacyPostAlias[] = LEGACY_POST_ALIASES,
): { source: string; destination: string }[] {
  const slugs = new Set(posts.map((p) => p.slugPath));
  const oldPaths = new Set(posts.map((p) => p.oldPath));
  const seen = new Set<string>();
  return aliases.map(({ source, slugPath }) => {
    if (!slugs.has(slugPath)) throw new Error(`별칭 대상 글 없음: ${source} → ${slugPath}`);
    if (oldPaths.has(source)) throw new Error(`별칭이 현재 구 주소와 겹침: ${source}`);
    if (seen.has(source)) throw new Error(`별칭 중복: ${source}`);
    seen.add(source);
    return { source, destination: `/posts/${slugPath}` };
  });
}
