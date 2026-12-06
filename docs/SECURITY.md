# Security & Rate Limiter Architecture

## 1. Secret Management
- Zero hardcoded tokens, API keys, PATs, or admin passwords in source code.
- All credentials read exclusively from environment variables (`.env.example` documents all keys).
- Admin login verified server-side (`/api/auth/login`) with `crypto.timingSafeEqual` and HMAC-SHA256 signed `HttpOnly` session cookies.

## 2. Input Validation, SSRF & Command Injection Prevention
- `core/security.js`:
  - `isNsfwInput()` — blocks NSFW/adult keywords globally in `core/handler.js` and scrape/search inputs.
  - `containsDangerousPattern()` — blocks shell metacharacters, `rm -rf`, `/etc/passwd`, `hosts.yml`, `.env` references.
  - `safeRepoPath()` — enforces `path.resolve` containment with `+ path.sep` and blocks sensitive files.
  - `validateExternalUrl()` — blocks `file://`, `localhost`, loopback, link-local (`169.254.169.254`), and private IPv4 ranges.
  - `safeAxiosConfig()` / `checkRobotsTxt()` — enforces timeout (`10s`), response size cap (`10 MB`), SSRF check, and `robots.txt` respect.

## 3. Multi-Dimensional Rate Limiter (`checkRateLimit`)
- **Dimensions:**
  1. **Per-User** (`RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS`, default 10 req / 30s)
  2. **Per-Command** (`RATE_LIMIT_CMD_MAX`, default 5 req / 30s)
  3. **Per-IP** (`RATE_LIMIT_IP_MAX`, default 30 req / 60s, for HTTP API routes)
- **Backends:** In-memory sliding window by default; optional Redis (`REDIS_URL`) for multi-instance persistence.
- **Anti-Session-Bypass:** Limits are keyed by IP + normalized user/JID, never by replaceable session cookies.
- **HTTP Behavior:** Returns `429 Too Many Requests` with `Retry-After` header and logs abuse via `lib/logger.js`.
