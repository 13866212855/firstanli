import crypto from 'node:crypto';
import { NextRequest } from 'next/server';

/**
 * 后台登录鉴权。管理员账号密码只存在于服务端常量中，
 * 不下发到浏览器、不在页面任何位置显示。
 */
const ADMIN_USER = 'admin';
const ADMIN_PASSWORD = 'admin123';
const COOKIE_NAME = 'firstanli_admin_session';
const SESSION_HOURS = 12;

/** 会话密钥优先取环境变量，缺省时用一个稳定的服务内部值。 */
function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || 'firstanli-admin-session-secret-v1';
}

export function checkAdminCredentials(username: unknown, password: unknown): boolean {
  const user = typeof username === 'string' ? username.trim() : '';
  const pass = typeof password === 'string' ? password : '';
  // 使用恒定时间比较，避免时序侧信道
  const userOk = crypto.timingSafeEqual(
    Buffer.from(user.padEnd(64, '\0')),
    Buffer.from(ADMIN_USER.padEnd(64, '\0'))
  );
  const passOk = crypto.timingSafeEqual(
    Buffer.from(pass.padEnd(64, '\0')),
    Buffer.from(ADMIN_PASSWORD.padEnd(64, '\0'))
  );
  return userOk && passOk;
}

/** 生成签名 token：payload(exp) + HMAC-SHA256。 */
export function createSessionToken(): string {
  const exp = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ exp })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: number;
    };
    return typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

export function isAdminRequest(req: NextRequest): boolean {
  return verifySessionToken(req.cookies.get(COOKIE_NAME)?.value);
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
export const ADMIN_SESSION_MAX_AGE = SESSION_HOURS * 60 * 60;
