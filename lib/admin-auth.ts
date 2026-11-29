import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';

/**
 * 后台登录鉴权。管理员账号密码仅在服务端校验，
 * 不下发到浏览器、不在页面任何位置显示。
 */
const COOKIE_NAME = 'firstanli_admin_session';
const SESSION_HOURS = 12;
const SECRET_FILE = path.join(process.cwd(), 'data', '.session-secret');

function getAdminUser(): string {
  return process.env.ADMIN_USERNAME || 'admin';
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || 'admin123';
}

const globalForSecret = globalThis as typeof globalThis & {
  __firstanliSessionSecret?: string;
};

function getSessionSecret(): string {
  if (process.env.ADMIN_SESSION_SECRET) {
    return process.env.ADMIN_SESSION_SECRET;
  }
  if (globalForSecret.__firstanliSessionSecret) {
    return globalForSecret.__firstanliSessionSecret;
  }
  try {
    if (fs.existsSync(SECRET_FILE)) {
      const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (existing.length >= 32) {
        globalForSecret.__firstanliSessionSecret = existing;
        return existing;
      }
    }
  } catch {
    // 忽略读取异常，下面回退生成
  }
  const generated = crypto.randomBytes(32).toString('hex');
  globalForSecret.__firstanliSessionSecret = generated;
  try {
    fs.mkdirSync(path.dirname(SECRET_FILE), { recursive: true });
    fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
  } catch {
    // 若目录不可写则保留进程内随机密钥
  }
  return generated;
}

export function checkAdminCredentials(username: unknown, password: unknown): boolean {
  const user = typeof username === 'string' ? username.trim() : '';
  const pass = typeof password === 'string' ? password : '';
  const expectedUser = getAdminUser();
  const expectedPass = getAdminPassword();

  const userBuf = Buffer.from(user.padEnd(64, '\0'));
  const expectedUserBuf = Buffer.from(expectedUser.padEnd(64, '\0'));
  const passBuf = Buffer.from(pass.padEnd(64, '\0'));
  const expectedPassBuf = Buffer.from(expectedPass.padEnd(64, '\0'));

  const userOk =
    userBuf.length === expectedUserBuf.length &&
    crypto.timingSafeEqual(userBuf, expectedUserBuf);
  const passOk =
    passBuf.length === expectedPassBuf.length &&
    crypto.timingSafeEqual(passBuf, expectedPassBuf);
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

function extractBearerToken(req: NextRequest): string | undefined {
  const auth = req.headers.get('authorization');
  if (!auth) return undefined;
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim();
}

export function isAdminRequest(req: NextRequest): boolean {
  const cookieToken = req.cookies.get(COOKIE_NAME)?.value;
  if (verifySessionToken(cookieToken)) return true;
  const bearerToken = extractBearerToken(req);
  return verifySessionToken(bearerToken);
}

/** 校验同源（防范针对 Cookie 鉴权写接口的 CSRF）。 */
export function verifySameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const allowedHosts = new Set<string>();
    const forwardedHost = req.headers.get('x-forwarded-host');
    const host = req.headers.get('host');
    if (forwardedHost) allowedHosts.add(forwardedHost.split(',')[0].trim());
    if (host) allowedHosts.add(host.split(',')[0].trim());
    if (process.env.APP_URL) {
      try {
        allowedHosts.add(new URL(process.env.APP_URL).host);
      } catch {
        // ignore invalid APP_URL
      }
    }
    return allowedHosts.has(originHost);
  } catch {
    return false;
  }
}

export function isHttpsRequest(req: NextRequest): boolean {
  const proto = req.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim().toLowerCase() === 'https';
  const forwarded = req.headers.get('forwarded');
  if (forwarded && /proto=https/i.test(forwarded)) return true;
  const origin = req.headers.get('origin');
  if (origin?.startsWith('https://')) return true;
  const referer = req.headers.get('referer');
  if (referer?.startsWith('https://')) return true;
  return req.url.startsWith('https://');
}

export function setSessionCookie(req: NextRequest, res: NextResponse, token: string): void {
  const secure = isHttpsRequest(req);
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    ...(secure ? { partitioned: true } : {}),
    path: '/',
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export function clearSessionCookie(req: NextRequest, res: NextResponse): void {
  const secure = isHttpsRequest(req);
  res.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    ...(secure ? { partitioned: true } : {}),
    path: '/',
    maxAge: 0,
  });
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
export const ADMIN_SESSION_MAX_AGE = SESSION_HOURS * 60 * 60;
