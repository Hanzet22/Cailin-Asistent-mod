import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { checkRateLimit, createAdminSessionToken, getClientIp } from '../../../../core/security.js';

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit({ ip, command: 'auth_login', maxIpRequests: 10 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan login. Coba lagi nanti.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  try {
    const { email, password } = await request.json();
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      return NextResponse.json(
        { error: 'Server ADMIN_EMAIL / ADMIN_PASSWORD belum dikonfigurasi di environment variables.' },
        { status: 503 }
      );
    }

    if (
      typeof email === 'string' &&
      typeof password === 'string' &&
      safeEqual(email.trim(), adminEmail.trim()) &&
      safeEqual(password.trim(), adminPassword.trim())
    ) {
      const token = createAdminSessionToken(adminEmail.trim());
      const res = NextResponse.json({ success: true, email: adminEmail.trim() });
      res.cookies.set('cailin_admin_session', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 24 * 60 * 60,
      });
      return res;
    }

    return NextResponse.json({ error: 'Email atau password salah!' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'Permintaan login tidak valid.' }, { status: 400 });
  }
}
