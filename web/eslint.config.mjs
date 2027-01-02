import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

import noUseEffect from "./eslint-rules/no-use-effect.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // useEffect 기본 금지. 외부 시스템 동기화만 사유와 함께 한 줄 해제한다.
    // 규칙 범위와 예외 규약은 eslint-rules/no-use-effect.mjs 상단 주석 참고.
    plugins: { project: { rules: { "no-use-effect": noUseEffect } } },
    rules: { "project/no-use-effect": "error" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // 옛 글 iframe 데모. 기존 공개 URL·바이트 그대로 보존한 실파일이라 수정·린트하지 않는다.
    "public/assets/js_study/**",
  ]),
]);

export default eslintConfig;
