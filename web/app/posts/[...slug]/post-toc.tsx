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
    <ol
      className={
        nested
          ? "mt-1 space-y-1 border-l border-zinc-200 pl-4 dark:border-zinc-800"
          : "space-y-1"
      }
    >
      {nodes.map((node) => (
        <li key={node.id}>
          <a
            href={`#${encodeURIComponent(node.id)}`}
            className={
              node.depth === 2
                ? "text-zinc-800 hover:underline dark:text-zinc-200"
                : "text-zinc-500 hover:underline"
            }
          >
            {node.text}
          </a>
          {node.children.length ? <TocList nodes={node.children} nested /> : null}
        </li>
      ))}
    </ol>
  );
}

/** 글 상세 목차. 정적 해시 링크만 쓰는 서버 컴포넌트라 클라이언트 JS가 없다. */
export function PostToc({ items }: { items: TocItem[] }) {
  if (!items.length) return null;
  return (
    <nav
      aria-label="목차"
      className="mb-8 rounded-lg border border-zinc-200 p-5 text-sm dark:border-zinc-800"
    >
      <p className="mb-3 font-semibold" aria-hidden="true">
        목차
      </p>
      <TocList nodes={buildTree(items)} />
    </nav>
  );
}
