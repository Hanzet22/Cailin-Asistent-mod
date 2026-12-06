import { NextResponse } from 'next/server';
import crypto from 'crypto';

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request) {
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
      return NextResponse.json({ success: true, email: adminEmail.trim() });
    }

    return NextResponse.json({ error: 'Email atau password salah!' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'Permintaan login tidak valid.' }, { status: 400 });
  }
}
