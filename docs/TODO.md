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

---

## What Has Not Been Done Yet
1. **Production Dependency Install & Build Verification:** `npm install` + `npm run build` (Next.js) and `cd webui && npm install && npm run build` (Astro) have not been executed in a live runtime environment yet.
2. **Rust WASM Compilation & Wiring:** `rust-core/` has not yet been compiled with `wasm-pack build --target web` and imported into `webui/src/components/CommandExplorer.vue`.
3. **Redis Client Integration:** `core/security.js` supports `REDIS_URL` configuration, but currently uses the in-memory sliding-window backend; a Redis client (e.g. `ioredis` / `redis`) is not wired yet.
4. **WebUI Feature Parity & Cutover:** `webui/` currently scaffolds the Command Explorer preview; login, live logs, pairing code generator, and status polling still live in Next.js `app/`.
5. **Rust Phase B & Phase C:** Phase B (Rust HTTP/IPC sidecar for `core/handler.js` hot path & scraper worker) and Phase C (full Rust evaluation) are planned in `docs/RUST-MIGRATION.md`, not yet implemented.

---

## Next Steps (Recommended Order)
1. **Configure `.env`:** Copy `.env.example` to `.env` and set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CSRF_SECRET`, `SESSION_SECRET`, and `OWNER_NUMBERS`.
2. **Install & Build Node 24 Apps:** Run `npm ci && npm run build` at repo root and `cd webui && npm install && npm run build` on Node 24 LTS.
3. **Compile Rust WASM (Phase A):** Run `cd rust-core && wasm-pack build --target web --out-dir ../webui/src/wasm` and wire `is_nsfw_input` / `validate_external_url` into `webui/`.
4. **Test Auth & Rate Limiter:** Verify `/api/account` and `/api/logs` return `401` when unauthenticated and `429` + `Retry-After` when rate-limited.
5. **Expand `webui/` & Wire Redis:** Port dashboard views (pairing, logs, status) to `webui/` and connect `REDIS_URL` in `core/security.js` for multi-instance deployments.
6. **Evaluate Phase B Rust Sidecar:** Once Phase A + WebUI are stable, benchmark and implement the Rust sidecar for `core/handler.js` and scraping.

See [`docs/CHECKLIST.md`](./CHECKLIST.md) for the full trackable checklist.
