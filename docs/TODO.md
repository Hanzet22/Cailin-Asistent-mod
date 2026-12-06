# Master TODO Roadmap (`Hanzet22/Cailin-Asistent-mod`)

Execution order for Tasks 2–10 (Task 1 `docs/` completed first):

| Order | Task | Scope / Files Affected | Risk | Status |
| :---: | :--- | :--- | :---: | :--- |
| 1 | **Task 1: Docs First** | `docs/TODO.md`, `docs/SECURITY.md`, `docs/WEBUI.md`, `docs/RUST-MIGRATION.md` | Low | In Progress |
| 2 | **Task 9: Delete `plugins/ai/` & `plugins/rpg/`** | Delete 15 plugin files; update `index.js`, `package.json`, `core/handler.js`, `plugins/main/menu.js`, `app/api/commands/route.js`, `app/api/chat/route.js`, `app/page.js`, `README.md` | Medium (breaking imports if missed) | Pending |
| 3 | **Task 2: Hardening Security** | `core/security.js`, `core/handler.js`, `app/api/auth/*`, `app/api/account/route.js`, `app/api/logs/route.js` | High | Pending |
| 4 | **Task 3: Rate Limiter Upgrade** | `core/security.js` (`checkRateLimit` per-user/cmd/IP + Redis optional), `app/api/*` (HTTP 429 + `Retry-After` + abuse logs) | Medium | Pending |
| 5 | **Task 10: Scrape System Hardening** | `lib/{catbox,ephoto,mediafire}.js`, `plugins/downloader/*`, `plugins/tools/*` | Medium | Pending |
| 6 | **Task 7 & 8: Internal Fonts & No 3rd-Party** | `public/fonts/*` (from `Fontesk-OFL-Family`), `app/layout.js`, `app/globals.css`, `app/page.js` | Low | Pending |
| 7 | **Task 6: `.env.example`** | `.env.example` | Low | Pending |
| 8 | **Task 4: WebUI (Astro+Vue+Tailwind+Houdini+TS+Rust WASM)** | `webui/*` (coexists with Next.js `app/`) | Low (isolated workspace) | Pending |
| 9 | **Task 5: Phased Rust Migration** | `rust-core/*` (Phase A WASM/sidecar) | Low | Pending |
