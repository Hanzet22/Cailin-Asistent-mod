import { NextResponse } from 'next/server';
import { getBotLogs } from '../../../lib/logger.js';
import { checkRateLimit, getClientIp, verifyAdminSession } from '../../../core/security.js';

export async function GET(request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit({ ip, command: 'api_logs' });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }
  if (!verifyAdminSession(request)) {
    return NextResponse.json({ error: 'Unauthorized: Admin session required' }, { status: 401 });
  }
  return NextResponse.json({ logs: getBotLogs() });
}
