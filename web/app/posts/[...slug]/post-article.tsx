"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";
import {
  CODE_COPY_ATTR,
  CODE_COPY_LABEL,
  CODE_COPY_STATUS_ATTR,
} from "@/lib/rehype-code-copy";

const RESET_MS = 2000;
const MESSAGE = {
  copied: "코드를 클립보드에 복사했습니다.",
  failed: "코드를 복사하지 못했습니다. 코드를 선택해 두었으니 직접 복사해 주세요.",
} as const;

/** HTTPS(보안 컨텍스트)의 Clipboard API만 쓴다. API가 없거나 거부되면 false. */
async function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** 복사에 실패하면 사용자가 직접 복사할 수 있게 코드 내용을 선택해 둔다. */
function selectContents(node: Node) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  selection.removeAllRanges();
  selection.addRange(range);
}

/**
 * 글 <article> 래퍼. 내용(children)은 서버에서 렌더한 그대로 두고, 본문(.post-content)
 * 안 코드 복사 버튼의 클릭만 이벤트 위임으로 처리한다.
 * 본문은 React가 관리하지 않는 정적 HTML이므로 버튼 문구와 블록별 status 영역을
 * DOM에 직접 쓴다. 상태는 블록(버튼) 단위로만 바뀌어 서로 덮어쓰지 않는다.
 */
export function PostArticle({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  // 버튼별 "복사 전 문구로 되돌리기" 타이머. 같은 버튼을 다시 누르면 이전 것을 취소한다.
  const resetTimers = useRef(new WeakMap<HTMLButtonElement, number>());

  async function handleClick(event: MouseEvent<HTMLElement>) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>(`button[${CODE_COPY_ATTR}]`);
    if (!button) return;
    const content = button.closest(".post-content");
    if (!content || !event.currentTarget.contains(content)) return;
    // 같은 버튼의 복사가 끝나기 전 중복 클릭은 무시한다(다른 버튼은 독립적으로 동작).
    if (button.dataset.copyState === "pending") return;
    const block = button.parentElement;
    const code = block?.querySelector(":scope > pre > code");
    const status = block?.querySelector(`:scope > [${CODE_COPY_STATUS_ATTR}]`);
    if (!code || !status) return;

    window.clearTimeout(resetTimers.current.get(button));
    button.dataset.copyState = "pending";
    // 같은 문구가 반복돼도 다시 읽히도록 비운 뒤, 복사 결과를 기다려 채운다.
    status.textContent = "";

    // 렌더된 코드와 완전히 같은 텍스트(들여쓰기·개행 그대로)를 복사한다.
    const ok = await copyText(code.textContent ?? "");
    if (!ok) selectContents(code);

    button.textContent = ok ? CODE_COPY_LABEL.copied : CODE_COPY_LABEL.failed;
    button.dataset.copyState = ok ? "copied" : "failed";
    status.textContent = ok ? MESSAGE.copied : MESSAGE.failed;

    resetTimers.current.set(
      button,
      window.setTimeout(() => {
        button.textContent = CODE_COPY_LABEL.idle;
        delete button.dataset.copyState;
      }, RESET_MS),
    );
  }

  return (
    <article className={className} onClick={handleClick}>
      {children}
    </article>
  );
}
