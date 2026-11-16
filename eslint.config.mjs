// ESLint 9 flat config（Next 16 已移除 `next lint`，改由 `eslint .` 執行）
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "node_modules/**",
    "public/**",
    "styled-source/**",
    "next-env.d.ts",
  ]),
]);
