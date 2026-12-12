# Master TODO Roadmap (`Hanzet22/Cailin-Asistent-mod`)

## What Has Been Done
All core cleanup, security hardening, Node 24 LTS upgrade, self-hosted fonts, and Phase A scaffolding are committed on `main`:

| Task | Scope / Files Affected | Commit | Status |
| :--- | :--- | :--- | :---: |
| **NSFW & Unsafe Removal** | Deleted 18 NSFW/cecan files + `eval.js` + `addplugin.js`; updated `README.md`, `package.json` (`>=24.0.0`), `Dockerfile` (`node:24-alpine`), `.nvmrc` | `213a5e3` | Done |
| **Task 1: Docs First** | Created `docs/TODO.md`, `docs/SECURITY.md`, `docs/WEBUI.md`, `docs/RUST-MIGRATION.md` | `61f7974` | Done |
| **Task 9: Delete `plugins/ai/` & `plugins/rpg/`** | Deleted 15 files; cleaned `index.js`, `package.json`, `core/handler.js`, `plugins/main/menu.js`, `app/api/*`, `app/page.js`, `README.md` | `3d3f702` | Done |
| **Tasks 2 & 3: Security & Rate Limiter** | Upgraded `core/security.js` (per-user/cmd/IP rate limiter, abuse logs, HMAC admin session), `core/handler.js`, `app/api/auth/*`, `app/api/account/route.js`, `app/api/logs/route.js` | `2109354` | Done |
| **Tasks 10 & 6: Scrape Hardening & `.env.example`** | Hardened `plugins/tools/{axiosget,axiospost,webscrape,ssweb}.js` & `lib/mediafire.js` (SSRF, `robots.txt`, timeout, size cap); added `.env.example` | `c836bad` | Done |
| **Tasks 7 & 8: Self-Hosted Fonts & No 3rd-Party** | Uploaded `MonaspaceArgon-{Regular,Bold}.otf` to `public/fonts/`; removed Google Fonts from `app/layout.js` & `app/globals.css` | `9852cf2` | Done |
| **Tasks 4 & 5: WebUI & Rust Phase A Scaffold** | Created `webui/` (Astro + Vue 3 + Tailwind + CSS Houdini + TS) & `rust-core/` (`wasm-bindgen` crate) while keeping Next.js `app/` intact | `dcc74c5` | Done |
| **License Normalization & NSFW Sweep** | Replaced `LICENSE` with canonical MIT text; README license section rewritten (no "All Rights Reserved", owner attribution + MIT usage notice); repo-wide NSFW sweep verified clean (protection-only code) | this PR | Done |
| **Security Tests & Redis Rate Limiter** | Added `tests/security.test.js` (28 tests, Node built-in runner, `npm test`); wired `REDIS_URL` (ioredis) with in-memory fallback + bucket pruning; gated proxy headers behind `TRUST_PROXY`; redirect re-validation in `safeFetch()`; blocked IPv6/CGNAT/mapped ranges in `validateExternalUrl()`; full review in `docs/SECURITY_REVIEW.md` | this PR | Done |
| **Deprecated Package & Dead-Link Purge** | Upstream account/repo deleted → removed npm-deprecated `fluent-ffmpeg` (direct `ffmpeg` CLI spawn in `lib/exif.js`) + `string-similarity`, and unused `file-type`/`moment-timezone`/`syntax-error`/`jimp`; added `overrides` for vulnerable transitive deps (`minimatch`, `css-what`, `css-select`) → `npm audit` clean; `core/updater.js` repointed to this fork; all dead `RynnStecu` links removed from README (attribution kept as text) | this PR | Done |
| **Full Dependency Upgrade + Baileys v7** | All deps bumped to latest: Baileys `7.2.0` (v7 lifecycle adapted — `autoConnect: false` + explicit `connect()` in `index.js`/`lib/cloneManager.js`/`lib/pairingService.js`; removed removed `printQRInTerminal` option), `chalk` 6, `chokidar` 6, `ioredis` 6, `pino` 10; removed unused `qrcode-terminal` + devDeps (`javascript-obfuscator`, `nodemon`); dead Telegram/Website links in startup banner replaced; contributors added (README + `package.json`) | this PR | Done |
| **OTA Update + Bloatware Purge + Attribution Footer** | `performOtaUpdate()` in `core/updater.js` (preflight→fetch→reset→npm ci, runtime data untouched) + owner plugin `!update`/`!ota` (+`--restart`); bloatware removed: `AGENT_PROOF.md`, duplicate `app/dash/`; WebUI attribution footer (Mommy Kyu · Hanzet22 · MIT); 6 new tests = 38 total + E2E smoke PASS | this PR | Done |
| **Rebrand to MinisterAgent** | All tracked files renamed: npm/docker/container `ministeragent`, repo refs `Hanzet22/Cailin-Asistent-mod`, admin cookie `ministeragent_admin_session`, banner/README/webui/chat replies → `MinisterAgent` (v2.1.0 synced), `rust-core` crate `ministeragent-rust-core`; original-project attribution (`Cailin-Asistent` by Mommy Kyu) kept per MIT notice | this PR | Done |
| **Eval Anti-Bypass Hardening** | `isBlockedCommand()` hardened against bypasses (NFKD accent fold + Cyrillic/Greek confusable-homoglyph map + separator stripping: `e.v.a.l`, `EV AL`, Cyrillic-`е` variants all blocked; blocklist normalized identically at construction); new `containsForbiddenCode()` + load-time guard in `CommandLoader.loadPlugin()` rejects any plugin containing `eval()`/`new Function()`/`Function()` ctor/`vm` before import; 4 new tests (32 total), smoke-verified live (evil plugins rejected, clean plugin loads, 102 real plugins 0 false positives) | this PR | Done |

---

## What Has Not Been Done Yet
1. **Rust WASM Compilation:** `rust-core/` compiles with `cd webui && npm run build:wasm` when a wasm-pack toolchain is available; until then the WebUI runs the 1:1 JS mirror via `src/wasm/rustBridge.ts` (verified fallback).
3. **Redirect-SSRF in Axios Plugins:** scrape plugins still follow up to 3 axios redirects to unvalidated targets (and DNS rebinding is unmitigated). `safeFetch()` now re-validates each hop; add an axios interceptor or migrate plugins to `safeFetch` (see `docs/SECURITY_REVIEW.md` H1).
5. **Rust Phase B & Phase C:** Phase B (Rust HTTP/IPC sidecar for `core/handler.js` hot path & scraper worker) and Phase C (full Rust evaluation) are planned in `docs/RUST-MIGRATION.md`, not yet implemented.
6. **Baileys v7 live pairing test:** v7 changes the connection lifecycle (native auto-reconnect disabled via `reconnect: false`, manual `connect()` added). Run one live pairing + message round-trip to confirm production behavior before deploying.

---

## Next Steps (Recommended Order)
1. **Configure `.env`:** Copy `.env.example` to `.env` and set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CSRF_SECRET`, `SESSION_SECRET`, `OWNER_NUMBERS`, and `TRUST_PROXY` (only `true` behind Cloudflare Tunnel / trusted proxy).
2. **Install & Build Node 24 Apps:** Run `npm ci && npm test && npm run build` at repo root and `cd webui && npm install && npm run build` on Node 24 LTS.
3. **Compile Rust WASM (Phase A):** Run `cd rust-core && wasm-pack build --target web --out-dir ../webui/src/wasm` and wire `is_nsfw_input` / `validate_external_url` into `webui/`.
4. **Test Auth & Rate Limiter:** Verify `/api/account` and `/api/logs` return `401` when unauthenticated and `429` + `Retry-After` when rate-limited (`npm test` covers the limiter core; add route-level integration tests next).
5. **Rust Phase B & Phase C:** see `docs/RUST-MIGRATION.md` (not yet implemented).
6. **Address `docs/SECURITY_REVIEW.md` follow-ups:** axios redirect re-validation, DNS pinning, CSRF binding, account-route hardening.
7. **Evaluate Phase B Rust Sidecar:** Once Phase A + WebUI are stable, benchmark and implement the Rust sidecar for `core/handler.js` and scraping.

See [`docs/CHECKLIST.md`](./CHECKLIST.md) for the full trackable checklist.
