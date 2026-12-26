import type { Element, ElementContent, Parents, Root } from "hast";

/** 서버 HTML과 클라이언트 핸들러가 함께 쓰는 표식과 문구 */
export const CODE_COPY_ATTR = "data-code-copy";
export const CODE_COPY_STATUS_ATTR = "data-code-copy-status";
export const CODE_COPY_LABEL = {
  idle: "코드 복사",
  copied: "복사됨",
  failed: "복사 실패",
} as const;

function isElement(node: ElementContent | undefined, tagName: string): node is Element {
  return node?.type === "element" && node.tagName === tagName;
}

/** 공백 텍스트를 빼고 자식이 <code> 하나뿐인 <pre>만 코드 블록으로 본다. */
function isCodeBlock(node: ElementContent): node is Element {
  if (!isElement(node, "pre")) return false;
  const meaningful = node.children.filter(
    (child) => !(child.type === "text" && child.value.trim() === ""),
  );
  return meaningful.length === 1 && isElement(meaningful[0], "code");
}

function wrap(pre: Element): Element {
  const button: Element = {
    type: "element",
    tagName: "button",
    properties: {
      type: "button",
      className: ["code-copy-button"],
      [CODE_COPY_ATTR]: "",
    },
    children: [{ type: "text", value: CODE_COPY_LABEL.idle }],
  };
  // 블록마다 따로 둔 안내 영역: 한 블록의 결과가 다른 블록의 안내를 덮어쓰지 않는다.
  const status: Element = {
    type: "element",
    tagName: "span",
    properties: {
      role: "status",
      className: ["code-copy-status"],
      [CODE_COPY_STATUS_ATTR]: "",
    },
    children: [],
  };
  return {
    type: "element",
    tagName: "div",
    properties: { className: ["code-block"] },
    children: [button, status, pre],
  };
}

function visit(parent: Parents) {
  parent.children = parent.children.map((child) => {
    if (child.type !== "element") return child;
    if (isCodeBlock(child)) return wrap(child);
    visit(child);
    return child;
  }) as typeof parent.children;
}

/**
 * pre > code 코드 블록을 div.code-block으로 감싸고 복사 버튼을 앞에 둔다.
 * 하이라이트 결과(.hljs 클래스와 span)는 그대로 두므로 rehype-highlight 뒤에 실행한다.
 * 실제 복사와 결과 안내는 클라이언트의 PostArticle이 클릭 이벤트 위임으로 처리한다.
 */
export default function rehypeCodeCopy() {
  return (tree: Root) => {
    visit(tree);
  };
}
