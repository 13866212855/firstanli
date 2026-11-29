import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest, verifySameOrigin } from '@/lib/admin-auth';
import {
  readLlmConfig,
  writeLlmConfig,
  maskApiKey,
  validateLlmBaseUrl,
  DEFAULT_LLM_CONFIG,
  LlmConfig,
} from '@/lib/llm-config';

/** 已登录时可读取配置；密钥以掩码形式返回，避免明文出现在页面上。 */
export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: '未登录。' }, { status: 401 });
  }
  const config = readLlmConfig();
  return NextResponse.json({
    config: { ...config, apiKey: maskApiKey(config.apiKey) },
    hasApiKey: Boolean(config.apiKey),
  });
}

/** 保存配置；apiKey 传入掩码（含 …）时表示保留原值；支持 action='reset' 恢复默认配置。 */
export async function PUT(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: '未登录。' }, { status: 401 });
  }
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: '非法跨站请求。' }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: '请求内容不是有效的 JSON。' }, { status: 400 });
  }
  const input = body as (Partial<LlmConfig> & { resetToDefault?: boolean }) | null;
  if (!input || typeof input !== 'object') {
    return NextResponse.json({ error: '请求内容格式不正确。' }, { status: 400 });
  }

  if (input.resetToDefault) {
    const saved = writeLlmConfig(DEFAULT_LLM_CONFIG);
    return NextResponse.json({
      ok: true,
      config: { ...saved, apiKey: maskApiKey(saved.apiKey) },
    });
  }

  const kept = readLlmConfig();
  const payload: Partial<LlmConfig> = { ...input };
  if (typeof payload.baseUrl === 'string' && payload.baseUrl.trim()) {
    const check = validateLlmBaseUrl(payload.baseUrl);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    payload.baseUrl = check.url;
  }
  if (typeof payload.apiKey === 'string' && payload.apiKey.includes('…')) {
    payload.apiKey = kept.apiKey;
  }
  const saved = writeLlmConfig(payload);
  return NextResponse.json({
    ok: true,
    config: { ...saved, apiKey: maskApiKey(saved.apiKey) },
  });
}
