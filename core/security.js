import crypto from 'crypto';
import net from 'net';
import path from 'path';
import { addBotLog } from '../lib/logger.js';

const NSFW_REGEX = /\b(nsfw|18\+|porn|porno|hentai|ecchi|lewd|nude|nudes|nudity|bikini|sexy|bokep|jav|xnxx|xvideos|pornhub|rule34|danbooru|gelbooru|nekopoi|loli|shota|waifu|cecan|boobs|tits|pussy|dick|cock|fuck|asshole|milf|bdsm|fetish)\b/i;

const DANGEROUS_INPUT_REGEX = /(rm\s+-rf|\/etc\/passwd|~\/\.config\/gh\/hosts\.yml|hosts\.yml|\.env\b|\$\(|`|;\s*(rm|cat|curl|wget|bash|sh|nc|python|node)\b|&&\s*(rm|cat|curl|wget|bash|sh)\b|\|\s*(bash|sh)\b)/i;

const SENSITIVE_PATH_SEGMENTS = [
  '.env',
  '.git',
  'hosts.yml',
  'creds.json',
  'config_overrides.json',
  'id_rsa',
  'id_ed25519',
];

// Look-alike characters (Cyrillic/Greek) folded to their Latin counterparts so
// blocked names cannot sneak past with homoglyph tricks (e.g. Cyrillic "е").
const CONFUSABLE_MAP = new Map(Object.entries({
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ѕ': 's',
  'κ': 'k', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'ν': 'v', 'м': 'm', 'ń': 'n', 'ď': 'd',
}));

// Blocklist entries are run through the same normalizer as incoming command
// names (function declaration is hoisted), so entries with digits ('gpt4') or
// separators keep matching after normalization.
const BLOCKED_COMMANDS = new Set([
  'eval', 'ev', 'exec', 'sh', 'terminal', 'addplugin',
  'nekopoi', 'nekopoisearch', 'nekopoi-search',
  'loli', 'randomloli', 'waifu', 'randomwaifu', 'waifurandom',
  'cecan', 'china', 'hijaber', 'indo', 'indonesia', 'jennie',
  'jepang', 'jisoo', 'justinaxie', 'korea', 'malaysia', 'rose',
  'ryujin', 'thailand', 'vietnam',
  'alya', 'deepseek', 'gpt4', 'ai',
  'adventure', 'craft', 'daily', 'equip', 'fish', 'inventory',
  'leaderboard', 'mine', 'opencrate', 'rest', 'shop', 'use',
].map(normalizeCommandName));

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
const rateBuckets = new Map();
const robotsCache = new Map();
const MAX_BUCKET_KEYS = 50_000;

function getSessionSecret() {
  return process.env.SESSION_SECRET || process.env.CSRF_SECRET || EPHEMERAL_SECRET;
}

export function logSecurityAbuse(category, details) {
  try {
    addBotLog('SECURITY', `[${category}] ${details}`);
  } catch {
    // ignore logger errors
  }
}

export function isNsfwInput(text) {
  if (!text || typeof text !== 'string') return false;
  return NSFW_REGEX.test(text);
}

export function containsDangerousPattern(text) {
  if (!text || typeof text !== 'string') return false;
  return DANGEROUS_INPUT_REGEX.test(text);
}

// Normalize a command name for blocklist matching: fold accents + confusable
// homoglyphs to Latin, lowercase, then strip every separator so bypasses like
// "e.v.a.l", "EV AL" or "!eval" collapse onto the plain blocked name.
function normalizeCommandName(cmdName) {
  return cmdName
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/./gs, (ch) => CONFUSABLE_MAP.get(ch) ?? ch)
    .replace(/[^a-z]/g, '');
}

export function isBlockedCommand(cmdName) {
  if (!cmdName || typeof cmdName !== 'string') return false;
  return BLOCKED_COMMANDS.has(normalizeCommandName(cmdName));
}

// Static source scan: identifies dynamic code-execution constructs in plugin
// source (eval, new Function, the vm module). This is the load-time backstop
// for BLOCKED_COMMANDS — a rogue or compromised plugin file is rejected by the
// CommandLoader before it is ever imported, so even a bypass of the runtime
// command guard has no eval implementation left to reach.
const FORBIDDEN_CODE_PATTERNS = [
  { re: /\beval\s*\(/, reason: 'eval()' },
  { re: /new\s+Function\s*\(/, reason: 'new Function()' },
  { re: /(^|[^.\w$])Function\s*\(\s*['"`]/, reason: 'Function() constructor' },
  { re: /require\s*\(\s*['"](?:node:)?vm['"]\s*\)/, reason: 'vm module' },
  { re: /from\s+['"](?:node:)?vm['"]/, reason: 'vm module' },
  { re: /import\s*\(\s*['"](?:node:)?vm['"]\s*\)/, reason: 'vm module' },
];

export function containsForbiddenCode(source) {
  if (typeof source !== 'string' || !source) return null;
  for (const { re, reason } of FORBIDDEN_CODE_PATTERNS) {
    if (re.test(source)) return reason;
  }
  return null;
}

export function safeRepoPath(baseDir, userPath) {
  if (!userPath || typeof userPath !== 'string') {
    throw new Error('Invalid path');
  }
  const normalizedInput = userPath.replace(/\\/g, '/').trim();
  if (normalizedInput.includes('\0') || path.isAbsolute(normalizedInput)) {
    throw new Error('Absolute or null-byte paths are not allowed');
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, normalizedInput);
  if (resolvedTarget !== resolvedBase && !resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Path traversal outside allowed directory is blocked');
  }
  const lower = resolvedTarget.toLowerCase();
  for (const seg of SENSITIVE_PATH_SEGMENTS) {
    if (lower.includes(seg)) {
      throw new Error(`Access to sensitive file (${seg}) is blocked`);
    }
  }
  return resolvedTarget;
}

function isPrivateIPv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) return true;
  const [a, b] = parts;
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

/**
 * Expand an IPv6 address (without brackets/zone) into 8 numeric groups.
 * Returns null when the address cannot be parsed.
 */
function expandIPv6(addr) {
  const [headRaw, tailRaw] = addr.split('::');
  const head = headRaw ? headRaw.split(':') : [];
  const tail = addr.includes('::') && tailRaw ? tailRaw.split(':') : [];
  const fill = 8 - head.length - tail.length;
  if (fill < 0 || (!addr.includes('::') && head.length !== 8)) return null;
  const groups = [...head, ...Array(fill).fill('0'), ...tail];
  const nums = groups.map((g) => parseInt(g, 16));
  if (nums.length !== 8 || nums.some((n) => Number.isNaN(n))) return null;
  return nums;
}

function isBlockedIpv6Host(hostNoBrackets) {
  const nums = expandIPv6(hostNoBrackets);
  if (!nums) return false;
  const isMapped = nums.slice(0, 5).every((n) => n === 0) && nums[5] === 0xffff;
  if (isMapped) {
    const v4 = `${nums[6] >> 8}.${nums[6] & 255}.${nums[7] >> 8}.${nums[7] & 255}`;
    return isPrivateIPv4(v4);
  }
  const unspecified = nums.every((n) => n === 0);
  const loopback = nums.slice(0, 7).every((n) => n === 0) && nums[7] === 1;
  const uniqueLocal = nums[0] >= 0xfc00 && nums[0] <= 0xfdff; // fc00::/7
  const linkLocal = nums[0] >= 0xfe80 && nums[0] <= 0xfebf;   // fe80::/10
  return unspecified || loopback || uniqueLocal || linkLocal;
}

export function validateExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, reason: 'URL is required' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'Invalid URL format' };
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { valid: false, reason: 'Only http and https protocols are allowed' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return { valid: false, reason: 'Access to local or internal hosts is blocked' };
  }

  // Node may keep the brackets on IPv6 hostnames; strip them for IP checks.
  const hostNoBrackets = host.replace(/^\[|\]$/g, '');
  if (net.isIP(hostNoBrackets) === 4) {
    if (isPrivateIPv4(hostNoBrackets)) {
      return { valid: false, reason: 'Access to private IP ranges is blocked' };
    }
  } else if (net.isIP(hostNoBrackets) === 6) {
    if (isBlockedIpv6Host(hostNoBrackets)) {
      return { valid: false, reason: 'Access to private IP ranges is blocked' };
    }
  }

  return { valid: true, url: parsed.toString() };
}

function pruneRateBuckets(now) {
  if (rateBuckets.size <= MAX_BUCKET_KEYS) return;
  for (const [key, timestamps] of rateBuckets) {
    const newest = timestamps[timestamps.length - 1];
    if (!newest || now - newest > 3_600_000) rateBuckets.delete(key);
    if (rateBuckets.size <= MAX_BUCKET_KEYS / 2) break;
  }
}

function checkBucket(key, maxRequests, windowMs) {
  const now = Date.now();
  pruneRateBuckets(now);
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - timestamps[0])) / 1000));
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

let redisClient = null;
let redisInitialized = false;

/**
 * Lazily initialize the Redis client from REDIS_URL.
 * Returns null when REDIS_URL is unset, ioredis is unavailable, or the
 * connection has not reached the "ready" state yet — in all cases the
 * caller falls back to the in-memory sliding-window backend.
 */
async function getRedisClient() {
  if (redisInitialized) return redisClient;
  redisInitialized = true;
  const url = process.env.REDIS_URL;
  if (!url) return null;
  try {
    const mod = await import('ioredis');
    const Redis = mod.default || mod;
    const client = new Redis(url, {
      connectTimeout: 3000,
      maxRetriesPerRequest: 2,
      enableOfflineQueue: false,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 500, 2000)),
    });
    // Prevent an unhandled 'error' event from crashing the process; the
    // rate limiter falls back to in-memory while Redis is unavailable.
    client.on('error', () => {});
    redisClient = client;
  } catch {
    redisClient = null;
  }
  return redisClient;
}

/**
 * Sliding-window rate limit backed by a Redis sorted set.
 * Returns null on any error so the caller can fall back to in-memory.
 */
async function redisCheckBucket(client, key, maxRequests, windowMs) {
  const now = Date.now();
  const zkey = `ministeragent:rl:${key}`;
  const windowStart = now - windowMs;
  try {
    const res = await client
      .multi()
      .zremrangebyscore(zkey, '-inf', `(${windowStart}`)
      .zcard(zkey)
      .zrange(zkey, 0, 0, 'WITHSCORES')
      .exec();
    if (!res || res.some((r) => !Array.isArray(r) || r[0])) return null;
    const count = Number(res[1][1]) || 0;
    const oldest = res[2][1] && res[2][1].length ? Number(res[2][1][1]) : null;
    if (count >= maxRequests) {
      const retryAfterSec = oldest
        ? Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
        : 1;
      return { allowed: false, retryAfterSec };
    }
    const member = `${now}:${crypto.randomBytes(8).toString('hex')}`;
    await client
      .multi()
      .zadd(zkey, String(now), member)
      .pexpire(zkey, windowMs + 1000)
      .exec();
    return { allowed: true, retryAfterSec: 0 };
  } catch {
    return null;
  }
}

/**
 * Multi-dimensional rate limiter (per-user, per-command, per-IP).
 * Uses Redis (REDIS_URL) when available for distributed/multi-instance
 * deployments, with an in-memory sliding-window fallback.
 */
export async function checkRateLimit(targetOrOpts, legacyOpts = {}) {
  const opts = typeof targetOrOpts === 'string'
    ? { userId: targetOrOpts, ...legacyOpts }
    : (targetOrOpts || {});

  const windowMs = Number(opts.windowMs || process.env.RATE_LIMIT_WINDOW_MS || 30_000);
  const maxUser = Number(opts.maxRequests || process.env.RATE_LIMIT_MAX || 10);
  const maxCmd = Number(opts.maxCmdRequests || process.env.RATE_LIMIT_CMD_MAX || 5);
  const maxIp = Number(opts.maxIpRequests || process.env.RATE_LIMIT_IP_MAX || 30);

  const redis = await getRedisClient();
  const redisReady = redis && redis.status === 'ready';

  async function bucket(key, maxRequests, effectiveWindowMs) {
    if (redisReady) {
      const res = await redisCheckBucket(redis, key, maxRequests, effectiveWindowMs);
      if (res) return res;
    }
    return checkBucket(key, maxRequests, effectiveWindowMs);
  }

  if (opts.userId) {
    const res = await bucket(`u:${opts.userId}`, maxUser, windowMs);
    if (!res.allowed) {
      logSecurityAbuse('RATE_LIMIT_USER', `user=${opts.userId} retry=${res.retryAfterSec}s`);
      return { ...res, dimension: 'user' };
    }
  }

  if (opts.userId && opts.command) {
    const res = await bucket(`c:${opts.userId}:${opts.command.toLowerCase()}`, maxCmd, windowMs);
    if (!res.allowed) {
      logSecurityAbuse('RATE_LIMIT_CMD', `user=${opts.userId} cmd=${opts.command} retry=${res.retryAfterSec}s`);
      return { ...res, dimension: 'command' };
    }
  }

  if (opts.ip) {
    const res = await bucket(`ip:${opts.ip}`, maxIp, Math.max(windowMs, 60_000));
    if (!res.allowed) {
      logSecurityAbuse('RATE_LIMIT_IP', `ip=${opts.ip} retry=${res.retryAfterSec}s`);
      return { ...res, dimension: 'ip' };
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(request) {
  // Only honor proxy headers when explicitly running behind a trusted proxy.
  // Otherwise X-Forwarded-For / X-Real-IP are client-spoofable and would let
  // attackers bypass per-IP rate limiting or poison abuse logs.
  if (process.env.TRUST_PROXY === 'true') {
    const fwd = request?.headers?.get?.('x-forwarded-for');
    if (fwd) return fwd.split(',')[0].trim();
    return request?.headers?.get?.('x-real-ip') || '127.0.0.1';
  }
  return request?.ip || request?.socket?.remoteAddress || '127.0.0.1';
}

export function createAdminSessionToken(email) {
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const payload = `${email}|${exp}`;
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  return `${payload}|${sig}`;
}

export function verifyAdminSession(request) {
  try {
    const cookieVal = request?.cookies?.get?.('ministeragent_admin_session')?.value;
    if (!cookieVal || typeof cookieVal !== 'string') return false;
    const parts = cookieVal.split('|');
    if (parts.length !== 3) return false;
    const [email, expStr, sig] = parts;
    if (Date.now() > Number(expStr)) return false;
    const expected = crypto.createHmac('sha256', getSessionSecret()).update(`${email}|${expStr}`).digest('hex');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function checkRobotsTxt(rawUrl) {
  if (process.env.SCRAPE_RESPECT_ROBOTS === 'false') return true;
  const check = validateExternalUrl(rawUrl);
  if (!check.valid) return false;
  const parsed = new URL(check.url);
  const origin = parsed.origin;

  let disallowed = robotsCache.get(origin);
  if (!disallowed) {
    disallowed = [];
    try {
      const res = await fetch(`${origin}/robots.txt`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        const text = await res.text();
        let inStar = false;
        for (const rawLine of text.split(/\r?\n/)) {
          const line = rawLine.split('#')[0].trim();
          if (/^User-agent:\s*\*/i.test(line)) inStar = true;
          else if (/^User-agent:/i.test(line)) inStar = false;
          else if (inStar && /^Disallow:\s*(.+)/i.test(line)) {
            const rule = line.replace(/^Disallow:\s*/i, '').trim();
            if (rule) disallowed.push(rule);
          }
        }
      }
    } catch {
      // fail open if robots.txt unreachable
    }
    robotsCache.set(origin, disallowed);
  }

  return !disallowed.some((rule) => rule === '/' || parsed.pathname.startsWith(rule));
}

export function safeAxiosConfig(rawUrl, extra = {}) {
  const check = validateExternalUrl(rawUrl);
  if (!check.valid) throw new Error(check.reason);
  const timeout = Number(process.env.SCRAPE_TIMEOUT_MS || 10000);
  const maxBytes = Number(process.env.SCRAPE_MAX_BYTES || 10 * 1024 * 1024);
  return {
    timeout,
    maxContentLength: maxBytes,
    maxBodyLength: maxBytes,
    maxRedirects: 3,
    ...extra,
  };
}

export async function safeFetch(rawUrl, options = {}) {
  const check = validateExternalUrl(rawUrl);
  if (!check.valid) throw new Error(check.reason);
  const allowedByRobots = await checkRobotsTxt(check.url);
  if (!allowedByRobots) throw new Error('Blocked by target robots.txt');
  const timeout = Number(process.env.SCRAPE_TIMEOUT_MS || 10000);
  // Follow redirects manually and re-validate every hop so a redirect
  // cannot be used to bypass the SSRF checks (DNS-rebinding / redirect SSRF).
  let currentUrl = check.url;
  for (let hop = 0; hop < 4; hop++) {
    const hopCheck = validateExternalUrl(currentUrl);
    if (!hopCheck.valid) throw new Error(`Redirect blocked: ${hopCheck.reason}`);
    const response = await fetch(hopCheck.url, {
      ...options,
      redirect: 'manual',
      signal: options.signal || AbortSignal.timeout(timeout),
    });
    if ([301, 302, 303, 307, 308].includes(response.status) && response.headers.get('location')) {
      const nextUrl = new URL(response.headers.get('location'), hopCheck.url).toString();
      try { await response.body?.cancel(); } catch { /* socket cleanup */ }
      currentUrl = nextUrl;
      continue;
    }
    return response;
  }
  throw new Error('Too many redirects');
}
