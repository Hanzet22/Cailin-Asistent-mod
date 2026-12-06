import path from 'path';
import net from 'net';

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
]);

// Sliding-window in-memory rate limiter
const rateBuckets = new Map();

/**
 * Checks whether text contains NSFW or blocked adult keywords.
 */
export function isNsfwInput(text) {
  if (!text || typeof text !== 'string') return false;
  return NSFW_REGEX.test(text);
}

/**
 * Checks whether input contains shell injection or sensitive-file access patterns.
 */
export function containsDangerousPattern(text) {
  if (!text || typeof text !== 'string') return false;
  return DANGEROUS_INPUT_REGEX.test(text);
}

/**
 * Checks whether a command name is explicitly blocked.
 */
export function isBlockedCommand(cmdName) {
  if (!cmdName || typeof cmdName !== 'string') return false;
  return BLOCKED_COMMANDS.has(cmdName.toLowerCase());
}

/**
 * Resolves a user-supplied relative path safely within baseDir,
 * blocking directory traversal and sensitive files.
 */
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

/**
 * Validates external HTTP/HTTPS URLs and blocks SSRF targets (localhost, private IPs, file://).
 */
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

/**
 * Per-user sliding-window rate limiter.
 * Default: max 10 commands per 30 seconds.
 */
export function checkRateLimit(senderJid, { maxRequests = 10, windowMs = 30_000 } = {}) {
  const key = String(senderJid || 'anonymous');
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    const retryAfterSec = Math.ceil((windowMs - (now - timestamps[0])) / 1000);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}
