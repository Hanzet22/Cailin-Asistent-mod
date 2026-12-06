import { NextResponse } from 'next/server';
import crypto from 'crypto';

const CSRF_SECRET = process.env.CSRF_SECRET || crypto.randomBytes(32).toString('hex');

export function generateCSRFToken() {
  const timestamp = Date.now().toString();
  const hmac = crypto.createHmac('sha256', CSRF_SECRET).update(timestamp).digest('hex');
  return `${timestamp}.${hmac}`;
}

export function verifyCSRFToken(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [timestamp, hmac] = parts;
  if (Date.now() - parseInt(timestamp, 10) > 24 * 60 * 60 * 1000) return false;
  const expectedHmac = crypto.createHmac('sha256', CSRF_SECRET).update(timestamp).digest('hex');
  const a = Buffer.from(hmac);
  const b = Buffer.from(expectedHmac);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET() {
  const csrfToken = generateCSRFToken();
  return NextResponse.json({ csrfToken });
}
