import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import {
  CACHE_NAME,
  buildManifest,
  buildOfflineHtml,
  buildServiceWorkerRegisterScript,
  buildServiceWorkerSource,
  pwa,
} from "./pwa.ts";

const ORIGIN = "https://kirkim.github.io";

test("manifest는 설치 조건(이름·시작 URL·standalone·192/512 아이콘)을 갖춘다", () => {
  const m = buildManifest();
  assert.equal(m.short_name, "KirKim");
  assert.ok(m.name.length > 0);
  assert.equal(m.start_url, "/");
  assert.equal(m.scope, "/");
  assert.equal(m.display, "standalone");
  assert.deepEqual(
    m.icons.map((i) => i.sizes),
    ["192x192", "512x512"],
  );
  assert.ok(m.icons.every((i) => i.type === "image/png" && i.purpose === "any"));
});

class FakeRequest {
  url: string;
  cache?: string;
  constructor(url: string, init?: { cache?: string }) {
    this.url = url;
    this.cache = init?.cache;
  }
}

/** 가짜 서비스 워커 전역에서 sw.js 본문을 실행하고 이벤트를 흘려 보낼 수 있게 한다 */
function loadServiceWorker(opts: {
  existingCaches?: string[];
  fetchImpl?: (req: FakeRequest) => Promise<unknown>;
  withPreload?: boolean;
}) {
  const listeners: Record<string, (event: unknown) => void> = {};
  const stores = new Map<string, Map<string, unknown>>();
  for (const name of opts.existingCaches ?? []) stores.set(name, new Map());
  const log: string[] = [];

  const caches = {
    open: async (name: string) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name)!;
      return {
        add: async (req: FakeRequest) => {
          log.push(`add:${req.url}:${req.cache}`);
          store.set(req.url, { cached: req.url });
        },
        match: async (url: string) => store.get(url),
      };
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  };

  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, fn: (event: unknown) => void) => {
      listeners[type] = fn;
    },
    skipWaiting: async () => log.push("skipWaiting"),
    clients: { claim: async () => log.push("claim") },
    registration: {
      navigationPreload: opts.withPreload
        ? { enable: async () => log.push("preload:enable") }
        : undefined,
    },
  };

  runInNewContext(buildServiceWorkerSource(), {
    self,
    caches,
    Request: FakeRequest,
    URL,
    Promise,
    fetch: opts.fetchImpl ?? (async () => ({ status: 200 })),
    Response: { error: () => ({ type: "error" }) },
  });

  /** waitUntil/respondWith에 넘긴 Promise를 끝까지 기다린다 */
  async function dispatch(type: string, extra: Record<string, unknown> = {}) {
    let waited: Promise<unknown> | undefined;
    let responded: Promise<unknown> | undefined;
    listeners[type]({
      ...extra,
      waitUntil: (p: Promise<unknown>) => (waited = p),
      respondWith: (p: Promise<unknown>) => (responded = p),
    });
    await waited;
    return { responded: responded === undefined ? undefined : await responded };
  }

  return { dispatch, stores, log };
}

function navigate(url: string, method = "GET") {
  return { request: { url, mode: "navigate", method } };
}

test("install: 오프라인 안내만 사이트 접두사 캐시에 네트워크 최신본으로 저장한다", async () => {
  const sw = loadServiceWorker({});
  await sw.dispatch("install");
  assert.deepEqual([...sw.stores.keys()], [CACHE_NAME]);
  assert.ok(CACHE_NAME.startsWith(pwa.cachePrefix));
  assert.deepEqual([...sw.stores.get(CACHE_NAME)!.keys()], [pwa.offlinePath]);
  assert.deepEqual(sw.log, [`add:${pwa.offlinePath}:reload`, "skipWaiting"]);
});

test("activate: 이 사이트의 이전 버전 캐시만 지우고 다른 캐시는 남긴다", async () => {
  const sw = loadServiceWorker({
    existingCaches: [`${pwa.cachePrefix}v0`, CACHE_NAME, "other-app-cache", "next-data"],
    withPreload: true,
  });
  await sw.dispatch("activate");
  assert.deepEqual([...sw.stores.keys()].sort(), [CACHE_NAME, "next-data", "other-app-cache"].sort());
  assert.deepEqual(sw.log, ["preload:enable", "claim"]);
});

test("fetch: 페이지 이동이 아닌 요청(RSC 데이터·이미지·POST·외부 origin)은 가로채지 않는다", async () => {
  let fetched = 0;
  const sw = loadServiceWorker({ fetchImpl: async () => (fetched++, { status: 200 }) });
  const cases = [
    { request: { url: `${ORIGIN}/posts/a/?_rsc=abc`, mode: "cors", method: "GET" } },
    { request: { url: `${ORIGIN}/assets/img/a.png`, mode: "no-cors", method: "GET" } },
    navigate(`${ORIGIN}/search/`, "POST"),
    navigate("https://example.com/"),
  ];
  for (const c of cases) {
    const r = await sw.dispatch("fetch", c);
    assert.equal(r.responded, undefined, c.request.url);
  }
  assert.equal(fetched, 0);
});

test("fetch: 온라인 이동은 서버 응답(404 포함)을 그대로 돌려준다", async () => {
  const notFound = { status: 404 };
  const sw = loadServiceWorker({ fetchImpl: async () => notFound });
  await sw.dispatch("install");
  const r = await sw.dispatch("fetch", navigate(`${ORIGIN}/no-such-page/`));
  assert.equal(r.responded, notFound);
});

test("fetch: navigation preload 응답이 있으면 다시 요청하지 않고 그대로 쓴다", async () => {
  let fetched = 0;
  const preloaded = { status: 200, preloaded: true };
  const sw = loadServiceWorker({ fetchImpl: async () => (fetched++, { status: 200 }) });
  const r = await sw.dispatch("fetch", {
    ...navigate(`${ORIGIN}/`),
    preloadResponse: Promise.resolve(preloaded),
  });
  assert.equal(r.responded, preloaded);
  assert.equal(fetched, 0);
});

test("fetch: 네트워크가 실패한 이동에만 캐시된 오프라인 안내를 준다", async () => {
  const sw = loadServiceWorker({
    fetchImpl: async () => {
      throw new TypeError("Failed to fetch");
    },
  });
  await sw.dispatch("install");
  const r = await sw.dispatch("fetch", navigate(`${ORIGIN}/posts/c/inout/a/`));
  assert.deepEqual(r.responded, { cached: pwa.offlinePath });
});

test("fetch: 오프라인 안내가 캐시에 없으면 네트워크 오류로 둔다", async () => {
  const sw = loadServiceWorker({
    fetchImpl: async () => {
      throw new TypeError("Failed to fetch");
    },
  });
  const r = await sw.dispatch("fetch", navigate(`${ORIGIN}/`));
  assert.deepEqual(r.responded, { type: "error" });
});

test("등록 스크립트: 지원 브라우저에서 load 후 /sw.js를 scope / 로 한 번 등록한다", () => {
  const calls: unknown[][] = [];
  const loadHandlers: (() => void)[] = [];
  const sandbox = {
    navigator: {
      serviceWorker: {
        register: (...args: unknown[]) => (calls.push(args), Promise.resolve()),
      },
    },
    document: { readyState: "interactive" },
    window: { addEventListener: (_: string, fn: () => void) => loadHandlers.push(fn) },
  };
  runInNewContext(buildServiceWorkerRegisterScript(), sandbox);
  assert.equal(calls.length, 0, "load 전에는 등록하지 않는다");
  loadHandlers.forEach((fn) => fn());
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "/sw.js");
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0][1])), { scope: "/", updateViaCache: "none" });

  // 이미 load가 끝난 뒤 실행되면 바로 등록한다
  const late: unknown[][] = [];
  runInNewContext(buildServiceWorkerRegisterScript(), {
    ...sandbox,
    navigator: { serviceWorker: { register: (...a: unknown[]) => (late.push(a), Promise.resolve()) } },
    document: { readyState: "complete" },
  });
  assert.equal(late.length, 1);
});

test("등록 스크립트: 서비스 워커 미지원 브라우저에서는 아무것도 하지 않는다", () => {
  assert.doesNotThrow(() =>
    runInNewContext(buildServiceWorkerRegisterScript(), {
      navigator: {},
      document: { readyState: "complete" },
      window: {},
    }),
  );
});

test("오프라인 안내는 외부 리소스 없이 혼자 그려지고 색인되지 않는다", () => {
  const html = buildOfflineHtml();
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /<html lang="ko">/);
  assert.doesNotMatch(html, /<link\b|<script\b|_next\//);
  assert.match(html, /prefers-color-scheme: dark/);
});
