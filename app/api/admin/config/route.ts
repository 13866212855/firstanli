import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { readLlmConfig, writeLlmConfig, maskApiKey, LlmConfig } from '@/lib/llm-config';

function requireAuth(req: NextRequest) {
  return isAdminRequest(req);
}

/** 已登录时可读取配置；密钥以掩码形式返回，避免明文出现在页面上。 */
export async function GET(req: NextRequest) {
  if (!requireAuth(req)) {
    return NextResponse.json({ error: '未登录。' }, { status: 401 });
  }
  const config = readLlmConfig();
  return NextResponse.json({
    config: { ...config, apiKey: maskApiKey(config.apiKey) },
    hasApiKey: Boolean(config.apiKey),
  });
}

/** 保存配置；apiKey 传入掩码（含 …）时表示保留原值。 */
export async function PUT(req: NextRequest) {
  if (!requireAuth(req)) {
    return NextResponse.json({ error: '未登录。' }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: '请求内容不是有效的 JSON。' }, { status: 400 });
  }
  const input = body as Partial<LlmConfig> | null;
  if (!input || typeof input !== 'object') {
    return NextResponse.json({ error: '请求内容格式不正确。' }, { status: 400 });
  }
  const kept = readLlmConfig();
  const payload: Partial<LlmConfig> = { ...input };
  if (typeof payload.apiKey === 'string' && payload.apiKey.includes('…')) {
    payload.apiKey = kept.apiKey;
  }
  const saved = writeLlmConfig(payload);
  return NextResponse.json({
    ok: true,
    config: { ...saved, apiKey: maskApiKey(saved.apiKey) },
  });
}
