# Security System Review (`Hanzet22/Cailin-Asistent-mod`)

> Review date: 2026-12-11 · Scope: `core/security.js`, `core/handler.js` usage, `app/api/auth/*`, `app/api/account/route.js`, `app/api/logs/route.js`, scrape plugins, `.env.example`.
> Verdict: **Good baseline hardening** (NSFW removal, HMAC admin sessions, multi-dim rate limiting, SSRF checks). Several gaps found and partially fixed in this PR.

## Findings

### HIGH

| # | Finding | Status |
| :--- | :--- | :--- |
| H1 | **Redirect/DNS SSRF gap.** `validateExternalUrl()` checks the hostname *before* DNS resolution. Axios scrape plugins follow up to 3 redirects to **unvalidated** targets, and a hostname can later resolve to an internal IP (DNS rebinding). `safeFetch()` now follows redirects manually and re-validates every hop (fixed here). Axios plugins still trust redirects — see "Recommended follow-ups". | Partially fixed |
| H2 | **Spoofable client IP.** `getClientIp()` unconditionally trusted `X-Forwarded-For`/`X-Real-IP`, letting any direct client rotate IPs to bypass per-IP rate limiting and poison abuse logs. Now gated behind `TRUST_PROXY=true` (fixed here). | Fixed |

### MEDIUM

| # | Finding | Status |
| :--- | :--- | :--- |
| M1 | **Unbounded in-memory rate-limit state.** `rateBuckets` never pruned keys that were never touched again → memory-pressure DoS with spoofed IPs, and limits are per-instance only. Fixed: pruning above 50k keys + optional Redis sorted-set backend (`REDIS_URL`) with automatic in-memory fallback. | Fixed |
| M2 | **CSRF token reuse.** `app/api/auth/session` signs only a timestamp: one token is valid for 24h, is issued to *unauthenticated* callers via `GET /api/auth/session`, and has no nonce. Impact is limited because protected routes also require the admin session cookie, but the CSRF check adds little real protection. | Open |
| M3 | **robots.txt fail-open.** `checkRobotsTxt()` allows scraping when robots.txt is unreachable (timeout/5xx). Documented tradeoff; consider fail-closed for known scrapers. | Open (documented) |
| M4 | **Login timing/length oracle.** `safeEqual()` in `app/api/auth/login` returns early when lengths differ, leaking credential length. Low practical impact with a strong random password; consider hashing both sides before comparing. | Open (low risk) |
| M5 | **Admin sessions are not revocable.** HMAC token has fixed 24h TTL, no `jti`/server-side state; compromised cookie stays valid until expiry. Consider short TTL + refresh, or per-session revocation list. | Open |

### LOW / INFO

| # | Finding | Status |
| :--- | :--- | :--- |
| L1 | `EPHEMERAL_SECRET` fallback means all admin sessions die on process restart when `SESSION_SECRET`/`CSRF_SECRET` are unset — secure default, good; ensure secrets are set in production to avoid surprise logouts. | OK |
| L2 | `validateExternalUrl()` now also blocks IPv6 loopback/unspecified (`::1`, `::`), unique-local `fc00::/7`, link-local `fe80::/10`, IPv4-mapped IPv6 (`::ffff:127.0.0.1`), and the CGNAT range `100.64.0.0/10`. Previously these were reachable. | Fixed |
| L3 | `app/api/account` `toggle_setting` writes `value` to `config_overrides.json` with only the key whitelisted — value type is unvalidated. Add per-key type checks. | Open |
| L4 | `app/api/account` 500 handler returns raw `error.message` to the client — minor info leak; return a generic message and keep details in logs. | Open |
| L5 | `DANGEROUS_INPUT_REGEX` matches the substring `.env` in normal chat text (false positives possible, e.g. "environment"). Acceptable tradeoff for a command firewall. | OK |
| L6 | Admin session cookie: `httpOnly`, `sameSite=strict`, `secure` in production — correct. | OK |
| L7 | Login rate limit (`auth_login`, 10 req/IP window) is now shared across instances when `REDIS_URL` is wired. | Improved |

## Fixed in this PR

1. **Tests** — `tests/security.test.js`: 28 tests covering `isNsfwInput`, `containsDangerousPattern`, `isBlockedCommand`, `safeRepoPath`, `validateExternalUrl` (IPv4/IPv6/mapped/CGNAT), `checkRateLimit` (user/command/IP dims, window expiry, legacy form), `getClientIp` (TRUST_PROXY on/off), admin session HMAC round-trip + tamper/expiry/malformed rejection, `checkRobotsTxt`, `safeAxiosConfig`. Run with `npm test` (Node built-in test runner, no new dev dependency).
2. **Redis rate limiting** — `checkRateLimit()` uses a Redis sorted-set sliding window (`ministeragent:rl:*`) when `REDIS_URL` is configured and reachable; falls back to the in-memory backend on any error or unset variable. Adds `ioredis` dependency.
3. **In-memory state pruning** — buckets pruned above 50k keys (oldest first).
4. **`getClientIp()` proxy gating** — `TRUST_PROXY=true` required to honor proxy headers.
5. **`safeFetch()` redirect re-validation** — every redirect hop re-runs the SSRF checks (max 4 hops).
6. **Broader private-range blocking** in `validateExternalUrl()` (see L2).

## Recommended follow-ups (ordered)

1. Add an axios request interceptor that re-validates each redirect URL (or switch the scrape plugins from axios to `safeFetch`).
2. Resolve DNS at validation time and pin the resolved IP for the actual connection (defeats DNS rebinding completely).
3. Bind CSRF tokens to the admin session and rotate them (M2).
4. Per-key type validation + generic 500 messages in `app/api/account` (L3, L4).
5. Hash both sides of credential comparison in login to remove the length oracle (M4).
6. Set `TRUST_PROXY=true` **only** in deployments that are actually behind Cloudflare Tunnel / a trusted reverse proxy.
