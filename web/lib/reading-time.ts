/**
 * 글 상세 헤더의 예상 읽기 시간.
 *
 * 본문 글자는 검색 색인과 같은 추출 함수(markdownToSearchText)로 얻는다. 그 함수는
 * front matter(getPostBody가 제거)·펜스 코드 블록·태그와 속성·이미지·링크 주소를 뺀다.
 * 검색은 4칸 들여쓰기 코드와 생 HTML `<pre>` 글자를 색인에 남기지만, 읽기 시간은
 * `excludeAllCodeBlocks` 옵션으로 화면의 코드 블록(`pre`)을 모두 뺀다.
 * 검색 색인(BodyIndex)은 기본 경로라 결과가 바뀌지 않는다.
 *
 * 한국어와 영문은 읽는 단위가 달라 따로 센다.
 * - 한글·한자·가나: 글자 수 ÷ CJK_CHARS_PER_MINUTE
 * - 영문·숫자: 단어 수 ÷ WORDS_PER_MINUTE (`use_actor`, `size_t` 같은 식별자는 한 단어)
 * 두 값을 더해 올림하고, 최소 1분으로 둔다. 셀 글자가 하나도 없으면 null(표시 생략).
 */
import { markdownToSearchText } from "./search-text.ts";

/** 한국어 기술 글 묵독 기준(음절/분). 설명 위주 글이라 소설보다 낮게 잡았다. */
export const CJK_CHARS_PER_MINUTE = 500;
/** 영문 기술 글 기준(단어/분). */
export const WORDS_PER_MINUTE = 200;

/** 한글 음절·자모, CJK 통합 한자, 가나 */
const CJK = /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
/** CJK가 아닌 글자·숫자 묶음. 밑줄·작은따옴표·하이픈으로 이어진 식별자/축약은 한 단어. */
const WORD = /[\p{L}\p{N}]+(?:['’_-][\p{L}\p{N}]+)*/gu;

export interface TextCounts {
  cjkChars: number;
  words: number;
}

/** 평문에서 CJK 글자 수와 그 밖의 단어 수를 센다. 섞인 토큰(`Swift에서`)은 양쪽으로 나뉜다. */
export function countReadingUnits(text: string): TextCounts {
  const cjkChars = text.match(CJK)?.length ?? 0;
  // CJK 글자를 공백으로 바꿔 `Swift에서` → `Swift` 한 단어만 남긴다
  const words = text.replace(CJK, " ").match(WORD)?.length ?? 0;
  return { cjkChars, words };
}

/** 셀 글자가 없으면 null, 있으면 올림한 분(최소 1). */
export function readingMinutes({ cjkChars, words }: TextCounts): number | null {
  if (cjkChars === 0 && words === 0) return null;
  const minutes = cjkChars / CJK_CHARS_PER_MINUTE + words / WORDS_PER_MINUTE;
  return Math.max(1, Math.ceil(minutes));
}

/** front matter를 뗀 Markdown 본문의 읽기 시간(분). 셀 본문이 없으면 null. */
export function markdownReadingMinutes(markdown: string): number | null {
  return readingMinutes(
    countReadingUnits(markdownToSearchText(markdown, { excludeAllCodeBlocks: true })),
  );
}
