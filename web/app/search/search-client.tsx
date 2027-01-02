"use client";

import Link from "next/link";
import { categoryTitle } from "@/lib/taxonomy";
import { useSearchParams } from "next/navigation";
import { Suspense, use, useDeferredValue, useState, type ReactNode } from "react";
import {
  searchPosts,
  tokenize,
  type BodyIndex,
  type SearchEntry,
} from "@/lib/search";

/**
 * 검색 화면의 클라이언트 부분. 서버가 넘긴 `entries`(요약)와, 필요할 때 불러오는
 * `/search-index.json`(본문)으로 브라우저 안에서만 검색한다. lib/posts.ts(node:fs)는 import하지 않는다.
 *
 * useEffect 없이 처리하는 방법
 * - 검색어 초기값: `?q=`를 useSearchParams로 읽어 useState 초기값으로만 쓴다.
 * - 주소 갱신: 입력 이벤트 핸들러에서 history.replaceState (Next.js 라우터와 연동됨).
 * - 본문 색인 로드: 포커스·입력 이벤트에서 fetch 프로미스를 만들고(성공하면 모듈에 1회 캐시,
 *   실패하면 캐시를 비워 다음 포커스·입력에서 재시도),
 *   결과 목록이 React `use()`로 읽는다. 아직 로딩 중이면 Suspense fallback이 요약 필드만으로
 *   검색한 결과를 먼저 보여 준다.
 */

type BodyLoad = { index: BodyIndex | null; failed: boolean };

let bodyIndexPromise: Promise<BodyLoad> | null = null;

function loadBodyIndex(): Promise<BodyLoad> {
  bodyIndexPromise ??= fetch("/search-index.json")
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((data: BodyIndex) =>
      data?.version === 1 ? { index: data, failed: false } : { index: null, failed: true },
    )
    .catch(() => {
      // 실패를 캐시에 고정하지 않는다. 다음 포커스·입력 때 새로 요청해 다시 시도한다.
      bodyIndexPromise = null;
      return { index: null, failed: true };
    });
  return bodyIndexPromise;
}

const inputClass =
  "min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-foreground placeholder:text-muted focus:border-accent focus:outline-2 focus:outline-offset-1 focus:outline-accent";

function SearchForm({
  children,
  onSubmit,
}: {
  children: ReactNode;
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form
      role="search"
      action="/search/"
      method="get"
      onSubmit={onSubmit}
      className="mt-6"
    >
      <label htmlFor="search-q" className="mb-1.5 block text-sm font-semibold">
        검색어
      </label>
      {children}
    </form>
  );
}

/** 정적 HTML에 들어가는 자리표시 입력창. 스크립트가 실행되면 SearchClient로 바뀐다. */
export function SearchFallback({ total }: { total: number }) {
  return (
    <>
      <SearchForm>
        <input
          id="search-q"
          name="q"
          type="search"
          autoComplete="off"
          placeholder="예: swift actor, 포인터"
          className={inputClass}
        />
      </SearchForm>
      <p className="mt-4 text-sm text-muted">전체 {total}편에서 검색합니다.</p>
    </>
  );
}

export function SearchClient({ entries }: { entries: SearchEntry[] }) {
  const initialQuery = useSearchParams().get("q") ?? "";
  const [query, setQuery] = useState(initialQuery);
  const [bodyPromise, setBodyPromise] = useState<Promise<BodyLoad> | null>(() =>
    initialQuery.trim() ? loadBodyIndex() : null,
  );
  // 입력은 즉시 반영하고, 본문까지 훑는 검색 계산은 한 박자 늦게 해도 되게 한다.
  const deferredQuery = useDeferredValue(query);

  function requestBodyIndex() {
    // 성공(또는 진행 중)이면 같은 프로미스가 돌아와 상태가 바뀌지 않는다. 실패했으면 새 요청.
    const next = loadBodyIndex();
    if (next !== bodyPromise) setBodyPromise(next);
  }

  function handleChange(value: string) {
    setQuery(value);
    requestBodyIndex();
    const url = new URL(window.location.href);
    if (value.trim()) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }

  const fallbackResults = (
    <Results entries={entries} query={deferredQuery} load={null} />
  );

  return (
    <>
      <SearchForm
        onSubmit={(e) => {
          // 결과는 입력하는 동안 이미 갱신된다. Enter는 모바일 키보드만 닫는다.
          e.preventDefault();
          (e.currentTarget.elements.namedItem("q") as HTMLInputElement | null)?.blur();
        }}
      >
        <input
          id="search-q"
          name="q"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          placeholder="예: swift actor, 포인터"
          aria-describedby="search-status"
          value={query}
          onFocus={requestBodyIndex}
          onChange={(e) => handleChange(e.target.value)}
          className={inputClass}
        />
      </SearchForm>
      {bodyPromise ? (
        <Suspense fallback={fallbackResults}>
          <BodyResults entries={entries} query={deferredQuery} promise={bodyPromise} />
        </Suspense>
      ) : (
        fallbackResults
      )}
    </>
  );
}

function BodyResults({
  entries,
  query,
  promise,
}: {
  entries: SearchEntry[];
  query: string;
  promise: Promise<BodyLoad>;
}) {
  const load = use(promise);
  return <Results entries={entries} query={query} load={load} />;
}

/** `load`가 null이면 본문 색인이 아직 없음(로딩 중이거나 요청 전). */
function Results({
  entries,
  query,
  load,
}: {
  entries: SearchEntry[];
  query: string;
  load: BodyLoad | null;
}) {
  const tokens = tokenize(query);
  const results = searchPosts(entries, query, load?.index ?? null);

  let status: string;
  if (tokens.length === 0) status = `전체 ${entries.length}편에서 검색합니다.`;
  else status = `“${query.trim()}” 검색 결과 ${results.length}편`;
  const note =
    tokens.length === 0
      ? null
      : load === null
        ? "본문 색인을 불러오는 중이라 제목·태그 결과만 표시합니다."
        : load.failed
          ? "본문 색인을 불러오지 못해 제목·부제·카테고리·태그에서만 찾았습니다. 검색어를 다시 입력하면 다시 시도합니다."
          : null;

  return (
    <>
      <div id="search-status" role="status" aria-live="polite" className="mt-4 text-sm">
        <p className="text-foreground">{status}</p>
        {note ? <p className="mt-1 text-muted">{note}</p> : null}
      </div>

      {tokens.length > 0 && results.length === 0 ? (
        <div className="mt-6 rounded-md border border-line bg-surface px-4 py-5 text-sm leading-relaxed text-muted break-keep">
          <p>일치하는 글이 없습니다. 단어 수를 줄이거나 다른 표기(예: 영문/한글)로 찾아 보세요.</p>
          <Link href="/" className="mt-2 inline-block font-semibold text-accent underline-offset-2 hover:underline">
            전체 글 목록 보기
          </Link>
        </div>
      ) : null}

      {results.length > 0 ? (
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {results.map(({ entry, snippet }) => (
            <li key={entry.slugPath}>
              <Link href={entry.href} className="group block py-4 sm:py-5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                  <span className="font-semibold text-accent">
                    <Highlight text={categoryTitle(entry.category)} tokens={tokens} />
                  </span>
                  <time dateTime={entry.date} className="tabular-nums">
                    {entry.date}
                  </time>
                  {entry.tags.length ? (
                    <span className="[overflow-wrap:anywhere]">
                      <Highlight text={entry.tags.map((t) => `#${t}`).join(" ")} tokens={tokens} />
                    </span>
                  ) : null}
                </div>
                <h2 className="mt-1.5 text-[1.0625rem] leading-snug font-semibold tracking-tight break-keep [overflow-wrap:anywhere] group-hover:text-accent">
                  <Highlight text={entry.title} tokens={tokens} />
                </h2>
                {entry.subtitle ? (
                  <p className="mt-1 text-sm text-muted [overflow-wrap:anywhere]">
                    <Highlight text={entry.subtitle} tokens={tokens} />
                  </p>
                ) : null}
                {snippet ? (
                  <p className="mt-1.5 text-sm leading-relaxed text-muted [overflow-wrap:anywhere]">
                    <span className="sr-only">본문 일치: </span>
                    <Highlight text={snippet} tokens={tokens} />
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 검색어와 일치한 부분을 `<mark>`로 감싼다(대소문자 무시). */
function Highlight({ text, tokens }: { text: string; tokens: string[] }) {
  if (tokens.length === 0) return text;
  const source = text.normalize("NFC");
  const re = new RegExp(`(${[...tokens].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|")})`, "gi");
  return source.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-sm bg-accent-soft px-0.5 text-foreground">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
