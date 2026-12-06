# WebUI Plan: Astro + Vue 3 + Tailwind + CSS Houdini + HTML5/CSS3/JS/TS + Rust WASM

## Coexistence Strategy
- Existing Next.js dashboard (`app/`) remains operational on port `3000` with zero breakage until the new `webui/` reaches feature parity.
- New WebUI lives in `webui/` and can be built/served independently.

## Stack Breakdown
- **Astro 5 (`webui/astro.config.mjs`):** Static/hybrid HTML5 shell, zero unnecessary JS by default.
- **Vue 3 + TypeScript (`webui/src/components/CommandExplorer.vue`):** Interactive islands (command search, category filtering, live status).
- **Tailwind CSS + CSS3 (`webui/tailwind.config.mjs`):** Neobrutalism utility classes, thick borders, solid shadows.
- **CSS Houdini Paint Worklet (`webui/public/worklets/neobrutal-grid.js`):** Custom `paint(neobrutalGrid)` background pattern with graceful CSS fallback.
- **Self-Hosted Fonts:** Uses local OFL fonts from `public/fonts/` (no Google Fonts or external CDNs).
- **Rust WASM (`rust-core/`):** Compiled via `wasm-pack` for heavy client-side UI logic (fast command fuzzy-filtering & URL/input validation) only — not a full UI rewrite.
