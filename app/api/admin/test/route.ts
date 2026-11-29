import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { readLlmConfig, LlmConfig } from '@/lib/llm-config';

type TestTarget = 'text' | 'image' | 'video';

function buildRequest(config: LlmConfig, target: TestTarget): { url: string; body: Record<string, unknown> } | null {
  const base = config.baseUrl.replace(/\/+$/, '');
  if (target === 'text') {
    return {
      url: `${base}/chat/completions`,
      body: {
        model: config.textModel,
        messages: [{ role: 'user', content: '请只回复 OK 两个字母。' }],
        max_tokens: 32,
        stream: false,
      },
    };
  }
  if (target === 'image') {
    return {
      url: `${base}/images/generations`,
      body: { model: config.imageModel, prompt: '一个红色的苹果', n: 1 },
    };
  }
  return null;
}

/** 后台连通性测试：文本 / 图片 / 视频模型分别调用对应端点。 */
export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: '未登录。' }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: '请求内容不是有效的 JSON。' }, { status: 400 });
  }
  const input = body as { target?: unknown; config?: Partial<LlmConfig> };
  const target = input?.target as TestTarget;
  if (target !== 'text' && target !== 'image' && target !== 'video') {
    return NextResponse.json({ error: '不支持的测试类型。' }, { status: 400 });
  }

  const current = readLlmConfig();
  const config: LlmConfig = {
    baseUrl: typeof input.config?.baseUrl === 'string' && input.config.baseUrl.trim()
      ? input.config.baseUrl.trim() : current.baseUrl,
    apiKey: typeof input.config?.apiKey === 'string' && input.config.apiKey.trim()
      && !input.config.apiKey.includes('…') ? input.config.apiKey.trim() : current.apiKey,
    textModel: typeof input.config?.textModel === 'string' && input.config.textModel.trim()
      ? input.config.textModel.trim() : current.textModel,
    imageModel: typeof input.config?.imageModel === 'string' && input.config.imageModel.trim()
      ? input.config.imageModel.trim() : current.imageModel,
    videoModel: typeof input.config?.videoModel === 'string' && input.config.videoModel.trim()
      ? input.config.videoModel.trim() : current.videoModel,
  };

  try {
    if (target === 'video') {
      // 视频服务参数因供应商而异，直接探测 /v1/videos 的连通性与模型可用性
      const base = config.baseUrl.replace(/\/+$/, '');
      const response = await fetch(`${base}/videos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({ model: config.videoModel, prompt: '一个红色的苹果落下' }),
        signal: AbortSignal.timeout(60000),
      });
      const text = await response.text();
      return NextResponse.json({
        ok: response.ok,
        status: response.status,
        detail: text.slice(0, 800),
      });
    }

    const built = buildRequest(config, target);
    if (!built) {
      return NextResponse.json({ error: '无法构造测试请求。' }, { status: 500 });
    }
    const response = await fetch(built.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(built.body),
      signal: AbortSignal.timeout(60000),
    });
    const text = await response.text();
    return NextResponse.json({
      ok: response.ok,
      status: response.status,
      detail: text.slice(0, 800),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ ok: false, status: 0, detail: message });
  }
}
