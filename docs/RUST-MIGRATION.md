# Phased Rust Migration Plan (No Big-Bang Rewrite)

## Guiding Principle
Keep `@whiskeysockets/baileys` WhatsApp socket management and plugin orchestration in Node.js 24 LTS while offloading CPU-bound, security-critical, and scraping workloads to Rust incrementally.

## Phase A — WASM & Sidecar Foundation (Current)
- **Rust (`rust-core/`):**
  - `is_nsfw_input(text)` & `contains_dangerous_pattern(text)`
  - `validate_external_url(url)` (SSRF & scheme validation)
  - `filter_commands(query, commands_json)` (for `webui/` WASM)
- **Node.js files that STAY:** `index.js`, `start-all.js`, `core/loader.js`, `core/serialize.js`, `lib/makeHelper.js`, `lib/cloneManager.js`, `lib/pairingService.js`, `data/db.js`, `plugins/*`.

## Phase B — Hot-Path & Sidecar Offload (Next)
- Move `core/handler.js` pre-dispatch filtering, rate-limiter state, and `safeFetch` scraping worker to a Rust HTTP/IPC sidecar (`RUST_SIDECAR_ENABLED=true`, `RUST_SIDECAR_URL`).
- Node.js `core/handler.js` delegates validation & rate checks to the sidecar with automatic local fallback.

## Phase C — Full Rust Evaluation (Future)
- Only after Phase A + B run stably in production, evaluate replacing remaining Node.js HTTP/API routes (`app/api/*`) with an Axum server.
