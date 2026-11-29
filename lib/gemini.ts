import { readLlmConfig, LlmConfig } from '@/lib/llm-config';

/**
 * 兼容旧路由的 import；实际使用的模型始终取自后台配置（textModel）。
 * 未配置时 lib/llm-config.ts 会回退到 DEFAULT_LLM_CONFIG。
 */
export const GEMINI_MODEL = 'agnes-2.5-flash';

export class AiDataError extends Error {
  readonly status = 502;

  constructor(message: string) {
    super(message);
    this.name = 'AiDataError';
  }
}

/** 请求本身不合法（空 body / 非法 JSON / 缺字段），应返回 4xx 而非 500。 */
export class RequestError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
  }
}

/**
 * 统一读取路由请求体：非法 JSON 返回 400（而不是落入 catch 变成 500），
 * 并通过 validate 做最小结构校验。
 */
export async function readJsonBody<T>(
  req: Request,
  validate?: (data: unknown) => data is T,
  label = '请求'
): Promise<T> {
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    throw new RequestError(`无法读取${label}内容。`);
  }
  if (!raw.trim()) {
    throw new RequestError(`${label}内容为空。`);
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new RequestError(`${label}内容不是有效的 JSON。`);
  }
  if (validate && !validate(data)) {
    throw new RequestError(`${label}缺少必要字段或字段格式不正确。`);
  }
  return data as T;
}

/**
 * 把 Gemini 风格的 responseSchema（Type.OBJECT 等字符串枚举）转成 OpenAI
 * json_schema 需要的 JSON Schema。Type 枚举的值本身就是大写字符串，
 * 这里统一转小写并补 strict 模式要求的 additionalProperties: false。
 */
function toJsonSchema(schema: unknown, inProperties = false): Record<string, unknown> {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return {};
  const src = schema as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(src)) {
    if (key === 'type' && typeof value === 'string') {
      out.type = value.toLowerCase();
    } else if (key === 'properties' && value && typeof value === 'object') {
      const props: Record<string, unknown> = {};
      for (const [name, child] of Object.entries(value as Record<string, unknown>)) {
        props[name] = toJsonSchema(child, true);
      }
      out.properties = props;
      out.additionalProperties = false;
      const required = Object.keys(props);
      if (required.length) out.required = required;
    } else if (key === 'items') {
      out.items = toJsonSchema(value);
    } else if (key === 'anyOf' && Array.isArray(value)) {
      out.anyOf = value.map((item) => toJsonSchema(item));
    } else if (key === 'enum' && Array.isArray(value)) {
      out.enum = value;
    } else if (value !== undefined && value !== null) {
      out[key] = value;
    }
  }
  // strict 模式下嵌套对象必须显式声明 additionalProperties
  if (inProperties && out.type === 'object' && !('properties' in out)) {
    out.additionalProperties = false;
  }
  return out;
}

/** 兼容 GoogleGenAI 的最小客户端：底层走 OpenAI 兼容协议。 */
export interface AiClientLike {
  models: {
    generateContent: (params: {
      model?: string;
      contents: string;
      config?: {
        thinkingConfig?: { thinkingLevel?: unknown };
        responseMimeType?: string;
        responseSchema?: unknown;
      };
    }) => Promise<{ text: string }>;
  };
}

function buildClient(config: LlmConfig): AiClientLike {
  const baseUrl = config.baseUrl.replace(/\/+$/, '');
  return {
    models: {
      generateContent: async ({ contents, config: requestConfig }) => {
        const schema = requestConfig?.responseSchema;
        const level = requestConfig?.thinkingConfig?.thinkingLevel;
        const body: Record<string, unknown> = {
          model: config.textModel,
          messages: [{ role: 'user', content: contents }],
          max_tokens: 8192,
          stream: false,
        };
        if (level === 'LOW') {
          body.reasoning_effort = 'none';
        } else if (level === 'MEDIUM') {
          body.reasoning_effort = 'low';
        }
        if (schema) {
          const jsonSchema = toJsonSchema(schema);
          body.response_format = {
            type: 'json_schema',
            json_schema: {
              name: 'generated_result',
              strict: true,
              schema: jsonSchema,
            },
          };
        }
        let response = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(180000),
        });
        // 若上游网关/模型不支持 strict json_schema 或 reasoning_effort='none'（返回 400），自动回退到标准 json_object + schema 提示
        if (response.status === 400) {
          const jsonSchema = schema ? toJsonSchema(schema) : null;
          const fallbackBody: Record<string, unknown> = {
            model: config.textModel,
            messages: [
              {
                role: 'user',
                content: jsonSchema
                  ? `${contents}\n\n【输出格式要求】必须严格返回单个合法 JSON 对象（不要输出任何额外说明或 Markdown 标记），字段结构严格遵循以下 JSON Schema：\n${JSON.stringify(jsonSchema)}`
                  : contents,
              },
            ],
            ...(jsonSchema ? { response_format: { type: 'json_object' } } : {}),
            max_tokens: 8192,
            stream: false,
          };
          response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${config.apiKey}`,
            },
            body: JSON.stringify(fallbackBody),
            signal: AbortSignal.timeout(180000),
          });
        }
        if (!response.ok) {
          const detail = await response.text().catch(() => '');
          throw new Error(`AI 服务返回 HTTP ${response.status}：${detail.slice(0, 300)}`);
        }
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string }; finish_reason?: string }>;
        };
        const text = data.choices?.[0]?.message?.content;
        if (typeof text !== 'string' || !text.trim()) {
          throw new AiDataError('AI 模型返回内容为空，请稍后重试。');
        }
        return { text };
      },
    },
  };
}

/** 每次调用都读取当前后台配置，修改配置后立即生效（无需重启）。 */
export function getGeminiClient(): AiClientLike {
  const config = readLlmConfig();
  if (!config.apiKey) {
    throw new Error('服务端未配置大模型 API Key，请登录 /admin 后台填写。');
  }
  return buildClient(config);
}

export async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        err instanceof AiDataError ||
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('timeout');
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      // 指数退避 + 随机抖动，避免多请求同步重试再次撞配额
      await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, attempt) + Math.random() * 500));
    }
  }
  throw lastError;
}

/** 去掉模型偶发包裹的 Markdown 代码围栏（```json ... ```）或前后说明文字。 */
function stripCodeFence(text: string): string {
  const fenceMatch = text.match(/```(?:json|[a-zA-Z]*)?\s*([\s\S]*?)\s*```/);
  if (fenceMatch) return fenceMatch[1].trim();
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }
  return text;
}

/** 轻量修复模型偶发的尾随逗号或字符串内未转义控制字符，仅作容错兜底。 */
function tryParseWithRepair(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    // 清除对象/数组末尾多余逗号，并把字符串中的裸换行/回车转义
    let inString = false;
    let escaped = false;
    let normalized = '';
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (escaped) {
        normalized += ch;
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        normalized += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        normalized += ch;
        continue;
      }
      if (inString) {
        if (ch === '\n') {
          normalized += '\\n';
          continue;
        }
        if (ch === '\r') {
          normalized += '\\r';
          continue;
        }
        if (ch === '\t') {
          normalized += '\\t';
          continue;
        }
      }
      normalized += ch;
    }
    normalized = normalized.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(normalized);
  }
}

export function parseAiJson<T>(
  text: string | undefined,
  validate: (data: unknown) => data is T,
  label: string
): T {
  if (!text || !text.trim()) {
    throw new AiDataError(`AI 模型返回内容为空，无法生成${label}，请稍后重试。`);
  }
  let data: unknown;
  try {
    data = tryParseWithRepair(stripCodeFence(text.trim()));
  } catch (err) {
    console.error(`[parseAiJson] failed for ${label}:`, err, text.slice(0, 400), '...', text.slice(-200));
    throw new AiDataError(`AI 模型返回的${label}数据格式异常，请稍后重试。`);
  }
  if (!validate(data)) {
    console.error(`[parseAiJson] validation failed for ${label}`);
    throw new AiDataError(`AI 模型返回的${label}缺少必要字段，请稍后重试。`);
  }
  return data;
}

export function extractApiErrorMessage(error: unknown): { message: string; status: number } {
  const raw = error instanceof Error ? error.message : String(error);
  if (error instanceof RequestError) {
    return { message: raw, status: error.status };
  }
  if (error instanceof AiDataError) {
    return { message: raw, status: 502 };
  }
  const sanitizedRaw = raw.replace(/sk-[A-Za-z0-9_-]{8,}/g, 'sk-***');
  if (
    raw.includes('unusual activity') ||
    raw.includes('temporarily restricted')
  ) {
    return {
      message:
        '大模型服务当前账号触发上游风控或临时限制（HTTP 403），已暂停后续生成；请前往 /admin 后台测试连通性、更换可用 API Key 或稍后再试。',
      status: 403,
    };
  }
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('HTTP 401') ||
    raw.includes('HTTP 403')
  ) {
    return {
      message: `大模型服务鉴权或权限受限（${sanitizedRaw.slice(0, 180)}），请前往 /admin 后台检查或更换 API Key。`,
      status: 403,
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      message: '当前模型请求频次达到配额限制，请稍候片刻再试。',
      status: 429,
    };
  }
  if (raw.includes('API Key') || raw.includes('API_KEY')) {
    return { message: '大模型配置存在问题，请前往 /admin 后台检查。', status: 500 };
  }
  // 其余未知错误只记录在服务端日志，不把原始异常文本（可能含内部细节）透传给前端
  console.error('[ai-route] unexpected error:', error);
  return {
    message: 'AI 服务暂时不可用，请稍后重试；若持续出现请联系管理员查看服务端日志。',
    status: 500,
  };
}
