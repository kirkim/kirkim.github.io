import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { buildGoogleIntegrationsScript, googleIntegrations } from "./google-integrations.ts";

const GTAG_SRC = "https://www.googletagmanager.com/gtag/js?id=G-KLR94SHST5";
const ADSENSE_SRC =
  "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7828371634863384";

test("구 Jekyll 값을 그대로 유지한다", () => {
  assert.equal(googleIntegrations.ga4MeasurementId, "G-KLR94SHST5");
  assert.equal(googleIntegrations.adsenseClient, "ca-pub-7828371634863384");
  assert.equal(
    googleIntegrations.searchConsoleVerification,
    "Ixhfok8XbSdPz2TKvzqpCROQE2Qlwd_8foTE_R68FIQ",
  );
  // 운영 origin은 siteConfig.url에서 온다
  assert.equal(googleIntegrations.productionOrigin, "https://kirkim.github.io");
});

/** 인라인 스크립트를 가짜 브라우저 전역에서 실행해 붙인 script와 dataLayer를 돌려준다 */
function run(origin: string, times = 1) {
  const appended: { src: string; async: boolean; crossOrigin?: string }[] = [];
  const window: Record<string, unknown> = {};
  const sandbox = {
    window,
    location: { origin },
    document: {
      createElement: () => ({}) as { src: string; async: boolean; crossOrigin?: string },
      head: { appendChild: (el: (typeof appended)[number]) => appended.push(el) },
    },
  };
  const code = buildGoogleIntegrationsScript();
  for (let i = 0; i < times; i++) runInNewContext(code, sandbox);
  const dataLayer = (window.dataLayer as IArguments[] | undefined) ?? [];
  // dataLayer는 vm 쪽 realm의 배열이므로 이 realm 배열로 옮겨 deepStrictEqual 비교가 되게 한다
  return { appended, dataLayer: Array.from(dataLayer, (a) => Array.from(a)) };
}

test("운영 origin이 아니면 아무것도 붙이지 않는다", () => {
  for (const origin of ["http://localhost:3000", "http://127.0.0.1:5068", "https://kirkim.github.io.evil.test"]) {
    const r = run(origin);
    assert.equal(r.appended.length, 0, origin);
    assert.equal(r.dataLayer.length, 0, origin);
  }
});

test("운영 origin에서는 로더 2개와 gtag config 1회만 둔다 (재실행해도 중복 없음)", () => {
  const r = run("https://kirkim.github.io", 2);
  assert.deepEqual(
    r.appended.map((s) => [s.src, s.async, s.crossOrigin]),
    [
      [GTAG_SRC, true, undefined],
      [ADSENSE_SRC, true, "anonymous"],
    ],
  );
  const commands = r.dataLayer.map((a) => a[0]);
  assert.deepEqual(commands, ["js", "config"]);
  assert.deepEqual(r.dataLayer[1], ["config", "G-KLR94SHST5"]);
  // 자체 page_view 이벤트나 Universal Analytics(ga/analytics.js)는 없다
  const code = buildGoogleIntegrationsScript();
  assert.doesNotMatch(code, /page_view|analytics\.js|UA-/);
});
