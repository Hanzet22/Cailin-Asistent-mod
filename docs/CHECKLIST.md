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
- [x] Add automated tests for `core/security.js` (`checkRateLimit`, `validateExternalUrl`, `safeRepoPath`, `verifyAdminSession`, `getClientIp`, ...) — 28 tests via Node built-in runner, `npm test`
- [x] Wire `REDIS_URL` client in `core/security.js` for distributed rate limiting (ioredis, with in-memory fallback) + bucket pruning
- [x] Gate `X-Forwarded-For`/`X-Real-IP` behind `TRUST_PROXY=true` in `getClientIp()`
- [x] Re-validate every redirect hop in `safeFetch()` (redirect-SSRF) and block IPv6/CGNAT/mapped-IP ranges in `validateExternalUrl()`
- [x] Full security system review documented in `docs/SECURITY_REVIEW.md`
- [x] Sweep repo for residual NSFW/hentai/18+/gore content — verified clean (only the `isNsfwInput` protection functions in `core/security.js`, `core/handler.js`, and scrape plugins remain; those are the blocklist, not features)
- [x] Replace `LICENSE` with the canonical MIT License text (`Copyright (c) 2026 Mommy Kyu`) — old text had a corrupted warranty clause
- [x] Update README license section: removed "All Rights Reserved", added fork attribution + MIT usage notice for the original owner
- [x] Dependency audit (upstream account deleted): removed npm-deprecated `fluent-ffmpeg` (replaced with direct `ffmpeg` CLI spawn in `lib/exif.js`, with timeout + maxBuffer hardening) and `string-similarity` (deprecated, unused); removed unused/vulnerable `file-type`, `moment-timezone`, `syntax-error`, `jimp`; bumped `cheerio` 1.2.0, `baileys` 6.7.24, `axios` 1.22.0, `next` 16.5.1, `react` 19.3.1, `ioredis` 5.11.1, `pino` 9.14.0
- [x] Add npm `overrides` pinning patched transitive versions (`minimatch ^3.1.5` ReDoS fix, `css-what ^8.1.0`, `css-select ^7.0.0`) — `npm audit` clean
- [x] Fix dead upstream pointer: `core/updater.js` update-check now targets `Hanzet22/Cailin-Asistent-mod` (upstream repo/account deleted)
- [x] Remove all dead `RynnStecu` links from README (badges, clone command, license section); attribution kept as plain text

## Remaining / Next Steps
- [ ] Copy `.env.example` to `.env` and populate production secrets (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CSRF_SECRET`, `SESSION_SECRET`, `OWNER_NUMBERS`, `TRUST_PROXY`)
- [ ] Run `npm install && npm run build` on Node 24 LTS and verify Next.js dashboard + Baileys bot startup
- [ ] Run `cd webui && npm install && npm run build` and verify Astro + Vue + Houdini Paint Worklet in browser
- [ ] Compile `rust-core/` via `wasm-pack build --target web --out-dir ../webui/src/wasm` and integrate WASM calls in `webui/`
- [ ] Add axios redirect re-validation (interceptor) or migrate scrape plugins from axios to `safeFetch` (redirect-SSRF, see `docs/SECURITY_REVIEW.md` H1)
- [ ] Pin DNS resolution at validation time to fully defeat DNS rebinding (see `docs/SECURITY_REVIEW.md`)
- [ ] Bind CSRF tokens to the admin session and rotate them (`docs/SECURITY_REVIEW.md` M2)
- [ ] Per-key type validation + generic 500 messages in `app/api/account` (`docs/SECURITY_REVIEW.md` L3, L4)
- [ ] Port remaining Next.js dashboard tabs (Login, Pairing, Live Logs, Status) to `webui/` before retiring `app/`
- [ ] Implement Phase B Rust sidecar (`RUST_SIDECAR_ENABLED=true`) for hot-path validation & scraping
