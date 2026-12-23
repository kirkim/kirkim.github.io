/**
 * 글 검색의 순수 로직(색인 타입 · 정규화 · 매칭 · 순위 · 본문 발췌).
 *
 * 서버(색인 생성)와 클라이언트(`app/search/search-client.tsx`)가 함께 쓰므로 node:fs 같은
 * 서버 전용 모듈을 import하지 않는다. 외부 검색 라이브러리 없이 부분 문자열 일치만 쓴다.
 *
 * 검색 대상 범위
 * - 즉시 검색(페이지에 포함): 제목 · 부제 · 카테고리 · 태그
 * - 본문 검색(`/search-index.json`, 검색창을 처음 사용할 때 한 번 불러옴): 코드 블록을 뺀 본문 텍스트
 */

/** 페이지에 직렬화해 넘기는 글 요약. 165편 기준 수십 KB. */
export interface SearchEntry {
  slugPath: string;
  /** 정적 export 기준 글 주소(`toExportHref` 결과) */
  href: string;
  title: string;
  subtitle: string;
  category: string;
  tags: string[];
  date: string;
}

/** `/search-index.json` 응답. `bodies[slugPath]` = 본문 평문(NFC). */
export interface BodyIndex {
  version: 1;
  bodies: Record<string, string>;
}

export interface SearchResult {
  entry: SearchEntry;
  score: number;
  /** 제목·태그 등 요약 필드에는 없고 본문에서만 찾은 검색어가 있을 때의 본문 발췌 */
  snippet: string | null;
}

/** 비교용 정규화: 유니코드 NFC(한글 자모 분리 형태 통일) + 소문자 + 공백 정리. */
export function normalize(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
}

/** 검색어를 공백 기준 단어로 나눈다. 중복 단어는 하나로 본다. */
export function tokenize(query: string): string[] {
  const n = normalize(query);
  if (!n) return [];
  return [...new Set(n.split(" "))];
}

/*
 * 입력할 때마다 같은 글을 다시 정규화하지 않도록 객체 단위로 캐시한다.
 * (본문 색인은 수백 KB라 키 입력마다 toLowerCase를 반복하면 체감 지연이 생길 수 있다.)
 */
type Fields = { title: string; tags: string; category: string; subtitle: string };
const fieldCache = new WeakMap<SearchEntry, Fields>();
const bodyCache = new WeakMap<BodyIndex, Map<string, string>>();

function normalizedFields(entry: SearchEntry): Fields {
  let f = fieldCache.get(entry);
  if (!f) {
    f = {
      title: normalize(entry.title),
      tags: normalize(entry.tags.join(" ")),
      category: normalize(entry.category),
      subtitle: normalize(entry.subtitle),
    };
    fieldCache.set(entry, f);
  }
  return f;
}

function normalizedBody(index: BodyIndex, slugPath: string): string {
  let m = bodyCache.get(index);
  if (!m) bodyCache.set(index, (m = new Map()));
  let b = m.get(slugPath);
  if (b === undefined) {
    b = normalize(index.bodies[slugPath] ?? "");
    m.set(slugPath, b);
  }
  return b;
}

/** 필드별 가중치. 제목에서 찾은 글이 본문에서만 찾은 글보다 위에 온다. */
const WEIGHT = { title: 10, tags: 6, category: 5, subtitle: 3, body: 1 } as const;

/**
 * 다중 단어는 AND 조건이다. 모든 단어가 (요약 필드 또는 본문) 어딘가에 있어야 결과에 든다.
 * 정렬: 점수 내림차순 → 최신 글 우선.
 * `bodyIndex`가 null이면(아직 불러오지 않음·실패) 요약 필드만으로 검색한다.
 */
export function searchPosts(
  entries: readonly SearchEntry[],
  query: string,
  bodyIndex: BodyIndex | null,
): SearchResult[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];

  const results: SearchResult[] = [];
  for (const entry of entries) {
    const fields = normalizedFields(entry);
    const rawBody = bodyIndex?.bodies[entry.slugPath] ?? "";
    const body = bodyIndex ? normalizedBody(bodyIndex, entry.slugPath) : "";

    let score = 0;
    let matchedAll = true;
    const bodyOnly: string[] = [];
    for (const token of tokens) {
      let tokenScore = 0;
      for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
        if (fields[key].includes(token)) tokenScore += WEIGHT[key];
      }
      if (tokenScore === 0) {
        const hits = countUpTo(body, token, 5);
        if (hits > 0) {
          // 본문에서만 찾은 단어: 1점 + 반복 등장(최대 5회) 가산 0.25씩 → 최대 2점(부제 3점 미만)
          tokenScore = WEIGHT.body + (hits - 1) * 0.25;
          bodyOnly.push(token);
        }
      }
      if (tokenScore === 0) {
        matchedAll = false;
        break;
      }
      score += tokenScore;
    }
    if (!matchedAll) continue;

    results.push({
      entry,
      score,
      snippet: bodyOnly.length ? makeSnippet(rawBody, bodyOnly[0]) : null,
    });
  }

  return results.sort(
    (a, b) =>
      b.score - a.score ||
      (a.entry.date < b.entry.date ? 1 : a.entry.date > b.entry.date ? -1 : 0),
  );
}

/** `text`에서 `token`이 나오는 횟수를 `limit`까지만 센다. */
function countUpTo(text: string, token: string, limit: number): number {
  let n = 0;
  for (let at = text.indexOf(token); at >= 0 && n < limit; at = text.indexOf(token, at + token.length)) n++;
  return n;
}

/**
 * 본문에서 검색어 주변을 잘라 보여 준다(앞뒤 `radius`자, 잘린 쪽에 `…`).
 * 원문과 정규화 문자열의 위치가 어긋날 수 있어(공백 정리·소문자 변환) 원문을 공백만 정리한 뒤
 * 소문자로 위치를 찾는다. 못 찾으면 본문 앞부분을 돌려준다.
 */
export function makeSnippet(text: string, token: string, radius = 40): string {
  const flat = text.normalize("NFC").replace(/\s+/g, " ").trim();
  const lower = flat.toLowerCase();
  const at = lower.length === flat.length ? lower.indexOf(token) : -1;
  if (at < 0) return flat.slice(0, radius * 2) + (flat.length > radius * 2 ? "…" : "");
  const start = Math.max(0, at - radius);
  const end = Math.min(flat.length, at + token.length + radius);
  return `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
}
