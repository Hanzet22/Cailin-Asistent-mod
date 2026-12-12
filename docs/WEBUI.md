# WebUI Plan: Astro + Vue 3 + Tailwind + CSS Houdini + HTML5/CSS3/JS/TS + Rust WASM

## Cutover Complete (this PR)
- The Next.js dashboard (`app/`) has been fully replaced by `webui/` (Astro 7 SSR). All 7 API endpoints were ported 1:1 (status, commands, logs, chat, account, auth login + session) with identical security (`core/security.js`: rate limit, admin session, CSRF).
- `webui/` runs on the latest stack: Astro 7.5.1 + @astrojs/node 11 (SSR standalone), Vue 3.5 islands, React 19.3 islands, Tailwind CSS 4 (CSS-first `@tailwindcss/vite`), CSS Houdini worklet, TypeScript strict, Rust WASM bridge with automatic JS fallback.
- `start-all.js` now serves the built Astro server (`webui/dist/server/entry.mjs`) on port 3000, or the Astro dev server when unbuilt.

## Stack Breakdown
- **Astro 7 (`webui/astro.config.ts`):** Static landing (prerendered HTML5) + SSR API endpoints via the Node adapter.
- **Vue 3 + TypeScript (`webui/src/components/CommandExplorer.vue`):** Interactive islands (command search, category filtering, live status).
- **Tailwind CSS 4 + CSS3 (`webui/src/styles/global.css`):** CSS-first `@theme` tokens, neobrutalism primitives (`nb-card`/`nb-btn`), solid shadows.
- **CSS Houdini Paint Worklet (`webui/public/worklets/neobrutal-grid.js`):** Custom `paint(neobrutalGrid)` background pattern with graceful CSS fallback.
- **Fonts:** Monaspace Argon (OFL) loaded via jsdelivr fontsource CDN `@font-face` — no bundled font binaries, no Google Fonts.
- **Rust Bridge (`webui/src/wasm/rustBridge.ts`):** loads the compiled `rust-core` WASM when present (`npm run build:wasm`), otherwise runs a 1:1 JS mirror and labels which core is active.
- **Docker (`webui/Dockerfile`):** multi-stage `node:24-alpine` — build (astro build) → slim runtime (`node ./dist/server/entry.mjs`).
- **Verified:** `npm install` (335 packages, 10s) + `astro build` (SSR server built) + live smoke: `/` 200, `/api/status` JSON, `/api/commands` 200, `/api/logs` 401 unauthenticated, `/api/chat` replies; root `npm test` 38/38; `npm audit` 0 vulnerabilities.
- **Rust WASM (`rust-core/`):** Compiled via `wasm-pack` for heavy client-side UI logic (fast command fuzzy-filtering & URL/input validation) only — not a full UI rewrite.
