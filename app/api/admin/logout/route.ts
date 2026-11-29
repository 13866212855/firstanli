import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookie, verifySameOrigin } from '@/lib/admin-auth';

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: '非法跨站请求。' }, { status: 403 });
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(req, res);
  return res;
}
