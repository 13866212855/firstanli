import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  checkAdminCredentials,
  createSessionToken,
} from '@/lib/admin-auth';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: '请求内容不是有效的 JSON。' }, { status: 400 });
  }
  const data = body as { username?: unknown; password?: unknown } | null;
  if (!data || !checkAdminCredentials(data.username, data.password)) {
    return NextResponse.json({ error: '账号或密码不正确。' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.HTTPS === 'true',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE,
  });
  return res;
}
