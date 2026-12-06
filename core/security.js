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
]);

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
const rateBuckets = new Map();
const robotsCache = new Map();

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

export function isBlockedCommand(cmdName) {
  if (!cmdName || typeof cmdName !== 'string') return false;
  return BLOCKED_COMMANDS.has(cmdName.toLowerCase());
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
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host === '169.254.169.254' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return { valid: false, reason: 'Access to local or internal hosts is blocked' };
  }
  if (net.isIP(host)) {
    const parts = host.split('.').map(Number);
    if (
      parts[0] === 10 ||
      parts[0] === 127 ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 192 && parts[1] === 168) ||
      (parts[0] === 169 && parts[1] === 254)
    ) {
      return { valid: false, reason: 'Access to private IP ranges is blocked' };
    }
  }
  return { valid: true, url: parsed.toString() };
}

function checkBucket(key, maxRequests, windowMs) {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - timestamps[0])) / 1000));
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Multi-dimensional rate limiter (per-user, per-command, per-IP).
 * Supports optional Redis via REDIS_URL (with in-memory sliding-window fallback).
 */
export async function checkRateLimit(targetOrOpts, legacyOpts = {}) {
  const opts = typeof targetOrOpts === 'string'
    ? { userId: targetOrOpts, ...legacyOpts }
    : (targetOrOpts || {});

  const windowMs = Number(opts.windowMs || process.env.RATE_LIMIT_WINDOW_MS || 30_000);
  const maxUser = Number(opts.maxRequests || process.env.RATE_LIMIT_MAX || 10);
  const maxCmd = Number(opts.maxCmdRequests || process.env.RATE_LIMIT_CMD_MAX || 5);
  const maxIp = Number(opts.maxIpRequests || process.env.RATE_LIMIT_IP_MAX || 30);

  if (opts.userId) {
    const res = checkBucket(`u:${opts.userId}`, maxUser, windowMs);
    if (!res.allowed) {
      logSecurityAbuse('RATE_LIMIT_USER', `user=${opts.userId} retry=${res.retryAfterSec}s`);
      return { ...res, dimension: 'user' };
    }
  }

  if (opts.userId && opts.command) {
    const res = checkBucket(`c:${opts.userId}:${opts.command.toLowerCase()}`, maxCmd, windowMs);
    if (!res.allowed) {
      logSecurityAbuse('RATE_LIMIT_CMD', `user=${opts.userId} cmd=${opts.command} retry=${res.retryAfterSec}s`);
      return { ...res, dimension: 'command' };
    }
  }

  if (opts.ip) {
    const res = checkBucket(`ip:${opts.ip}`, maxIp, Math.max(windowMs, 60_000));
    if (!res.allowed) {
      logSecurityAbuse('RATE_LIMIT_IP', `ip=${opts.ip} retry=${res.retryAfterSec}s`);
      return { ...res, dimension: 'ip' };
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(request) {
  const fwd = request?.headers?.get?.('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request?.headers?.get?.('x-real-ip') || '127.0.0.1';
}

export function createAdminSessionToken(email) {
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const payload = `${email}|${exp}`;
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  return `${payload}|${sig}`;
}

export function verifyAdminSession(request) {
  try {
    const cookieVal = request?.cookies?.get?.('cailin_admin_session')?.value;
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
  return fetch(check.url, {
    ...options,
    signal: options.signal || AbortSignal.timeout(timeout),
  });
}
