import type { TocItem } from "@/lib/markdown";

interface TocNode extends TocItem {
  children: TocNode[];
}

/**
 * 평평한 heading 목록을 중첩 목록으로 바꾼다.
 * 각 항목은 앞에서 가장 가까운 "더 얕은" heading의 자식이 된다.
 * h2 다음 바로 h4가 와도 h2의 자식이 되므로 단계가 빠진 글도 깨지지 않는다.
 */
function buildTree(items: TocItem[]): TocNode[] {
  const root: TocNode[] = [];
  const stack: TocNode[] = [];
  for (const item of items) {
    const node: TocNode = { ...item, children: [] };
    while (stack.length && stack[stack.length - 1].depth >= node.depth) {
      stack.pop();
    }
    (stack.length ? stack[stack.length - 1].children : root).push(node);
    stack.push(node);
  }
  return root;
}

function TocList({ nodes, nested }: { nodes: TocNode[]; nested?: boolean }) {
  return (
    <ol className={nested ? "pl-3" : undefined}>
      {nodes.map((node) => (
        <li key={node.id}>
          {/* block + py-1: 줄마다 24px 이상의 터치·클릭 영역. 긴 제목은 한국어 어절 단위로 줄바꿈. */}
          <a
            href={`#${encodeURIComponent(node.id)}`}
            className={`block rounded-sm py-1 break-keep [overflow-wrap:anywhere] hover:text-accent ${
              node.depth === 2 ? "text-foreground" : "text-muted"
            }`}
          >
            {node.text}
          </a>
          {node.children.length ? <TocList nodes={node.children} nested /> : null}
        </li>
      ))}
    </ol>
  );
}

/**
 * 글 상세 목차. 정적 해시 링크만 쓰는 서버 컴포넌트라 클라이언트 JS가 없다.
 * - 좁은 화면: 본문 앞 테두리 상자.
 * - lg 이상: 그리드 오른쪽 칸에서 sticky. 목차가 화면보다 길면 목차 안에서만 세로 스크롤된다.
 */
export function PostToc({ items }: { items: TocItem[] }) {
  if (!items.length) return null;
  return (
    <nav
      aria-labelledby="post-toc-heading"
      className="mb-10 rounded-lg border border-line px-4 py-3.5 text-sm leading-snug lg:sticky lg:top-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mb-0 lg:max-h-[calc(100dvh-4rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:rounded-none lg:border-0 lg:border-l lg:py-1 lg:pr-2 lg:pl-4"
    >
      <h2
        id="post-toc-heading"
        className="mb-2 text-xs font-semibold tracking-wide text-muted"
      >
        목차
      </h2>
      <TocList nodes={buildTree(items)} />
    </nav>
  );
}
