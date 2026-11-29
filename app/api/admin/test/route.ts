import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest, verifySameOrigin } from '@/lib/admin-auth';
import { readLlmConfig, validateLlmBaseUrl, LlmConfig } from '@/lib/llm-config';

type TestTarget = 'text' | 'image' | 'video';

function isGoogleGeminiHost(baseUrl: string): boolean {
  try {
    return new URL(baseUrl).hostname === 'generativelanguage.googleapis.com';
  } catch {
    return false;
  }
}

function buildRequest(
  config: LlmConfig,
  target: TestTarget
): { url: string; body: Record<string, unknown> } | null {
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
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: '非法跨站请求。' }, { status: 403 });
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
  const rawBaseUrl =
    typeof input.config?.baseUrl === 'string' && input.config.baseUrl.trim()
      ? input.config.baseUrl.trim()
      : current.baseUrl;
  const urlCheck = validateLlmBaseUrl(rawBaseUrl);
  if (!urlCheck.ok) {
    return NextResponse.json({ ok: false, status: 400, detail: urlCheck.error });
  }

  const config: LlmConfig = {
    baseUrl: urlCheck.url,
    apiKey:
      typeof input.config?.apiKey === 'string' &&
      input.config.apiKey.trim() &&
      !input.config.apiKey.includes('…')
        ? input.config.apiKey.trim()
        : current.apiKey,
    textModel:
      typeof input.config?.textModel === 'string' && input.config.textModel.trim()
        ? input.config.textModel.trim()
        : current.textModel,
    imageModel:
      typeof input.config?.imageModel === 'string' && input.config.imageModel.trim()
        ? input.config.imageModel.trim()
        : current.imageModel,
    videoModel:
      typeof input.config?.videoModel === 'string' && input.config.videoModel.trim()
        ? input.config.videoModel.trim()
        : current.videoModel,
  };

  const isGemini = isGoogleGeminiHost(config.baseUrl);

  try {
    // Google Gemini 原生端点对图片与视频模型有专门协议与免费额度限制
    if (isGemini && target === 'video') {
      return NextResponse.json({
        ok: false,
        status: 400,
        detail:
          'Google Gemini 官方免费版不提供视频生成接口（无兼容 /videos 端点；Veo / gemini-omni-1.2-flash 需付费计费并走原生异步接口）。本系统前台仅调用「文本模型」，文本测试通过即可保存使用。',
      });
    }

    if (isGemini && target === 'image') {
      const model = config.imageModel.trim();
      const response = model.startsWith('gemini-')
        ? await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': config.apiKey,
              },
              body: JSON.stringify({
                contents: [{ parts: [{ text: 'Draw a red apple' }] }],
                generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
              }),
              signal: AbortSignal.timeout(60000),
            }
          )
        : await fetch('https://generativelanguage.googleapis.com/v1beta/openai/images/generations', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${config.apiKey}`,
            },
            body: JSON.stringify({ model, prompt: 'A red apple', n: 1 }),
            signal: AbortSignal.timeout(60000),
          });
      const text = await response.text();
      if (!response.ok) {
        return NextResponse.json({
          ok: false,
          status: response.status,
          detail: `Google Gemini 图片接口返回 ${response.status}：免费版 API Key 通常不包含生图额度，且 ${model} 可能不支持生图或需开通计费（付费生图模型如 gemini-3.1-flash-lite-image / gemini-nano-banana-2.1）。本系统前台仅依赖「文本模型」，无需生图接口即可正常使用。原始响应：${text.slice(0, 260)}`,
        });
      }
      return NextResponse.json({
        ok: true,
        status: response.status,
        detail: text.slice(0, 400),
      });
    }

    if (target === 'video') {
      const response = await fetch(`${config.baseUrl}/videos`, {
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
