# Project Checklist (`Hanzet22/Cailin-Asistent-mod`)

## Completed
- [x] Delete all NSFW, `cecan`, `loli`, `waifu`, and `nekopoi` commands (`213a5e3`)
- [x] Remove `eval.js` and `addplugin.js` remote code execution plugins (`213a5e3`)
- [x] Upgrade `package.json` (`engines.node >= 24.0.0`), `Dockerfile` (`node:24-alpine`), and `.nvmrc` (`24`) (`213a5e3`)
- [x] Create `docs/` planning files (`TODO.md`, `SECURITY.md`, `WEBUI.md`, `RUST-MIGRATION.md`) (`61f7974`)
- [x] Delete `plugins/ai/` and `plugins/rpg/` and remove all references (`3d3f702`)
- [x] Implement `core/security.js` (NSFW blocklist, anti-injection, `safeRepoPath`, SSRF blocklist, multi-dim `checkRateLimit`, HMAC admin session) (`2109354`)
- [x] Require admin session auth & `429` rate limiting on `/api/account` and `/api/logs` (`2109354`)
- [x] Harden scrape plugins (`axiosget`, `axiospost`, `webscrape`, `ssweb`, `lib/mediafire.js`) with SSRF, `robots.txt`, timeout & size cap (`c836bad`)
- [x] Add `.env.example` with all required variables documented (`c836bad`)
- [x] Self-host `MonaspaceArgon` OFL fonts in `public/fonts/` and remove Google Fonts links (`9852cf2`)
- [x] Scaffold `webui/` (Astro + Vue 3 + Tailwind + CSS Houdini + TS) & `rust-core/` Phase A crate (`dcc74c5`)

## Remaining / Next Steps
- [ ] Copy `.env.example` to `.env` and populate production secrets (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CSRF_SECRET`, `SESSION_SECRET`, `OWNER_NUMBERS`)
- [ ] Run `npm install && npm run build` on Node 24 LTS and verify Next.js dashboard + Baileys bot startup
- [ ] Run `cd webui && npm install && npm run build` and verify Astro + Vue + Houdini Paint Worklet in browser
- [ ] Compile `rust-core/` via `wasm-pack build --target web --out-dir ../webui/src/wasm` and integrate WASM calls in `webui/`
- [ ] Add automated tests for `core/security.js` (`checkRateLimit`, `validateExternalUrl`, `safeRepoPath`, `verifyAdminSession`)
- [ ] Wire `REDIS_URL` client in `core/security.js` for distributed rate limiting
- [ ] Port remaining Next.js dashboard tabs (Login, Pairing, Live Logs, Status) to `webui/` before retiring `app/`
- [ ] Implement Phase B Rust sidecar (`RUST_SIDECAR_ENABLED=true`) for hot-path validation & scraping
