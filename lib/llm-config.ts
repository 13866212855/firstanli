import fs from 'node:fs';
import path from 'node:path';

/**
 * 大模型运行时配置。配置保存在 data/llm-config.json，
 * Docker 部署时该目录通过卷挂载，因此后台修改可跨容器重启保留。
 * 凭据只存在于服务端，不下发到浏览器。
 */
export interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  textModel: string;
  imageModel: string;
  videoModel: string;
}

export const DEFAULT_LLM_CONFIG: LlmConfig = {
  baseUrl: 'https://apihub.agnes-ai.com/v1',
  apiKey: 'sk-vWM7RHG5n7bljBNi3GgHfygxqiKlUYrPWZLLSUByIGm4BiM9',
  textModel: 'agnes-2.5-flash',
  imageModel: 'agnes-image-2.1-flash',
  videoModel: 'agnes-video-v2.0',
};

const CONFIG_DIR = path.join(process.cwd(), 'data');
const CONFIG_FILE = path.join(CONFIG_DIR, 'llm-config.json');

const trimStr = (v: unknown, fallback: string): string =>
  typeof v === 'string' && v.trim() ? v.trim() : fallback;

/** 校验 Base URL 合法性并防范内网/回环 SSRF。 */
export function validateLlmBaseUrl(rawUrl: string): { ok: true; url: string } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'API Base URL 格式无效。' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'API Base URL 仅支持 http 或 https 协议。' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '169.254.169.254' ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return { ok: false, error: '不允许将内网或本地回环地址设为 API Base URL。' };
  }
  return { ok: true, url: rawUrl.trim().replace(/\/+$/, '') };
}

/** 读取配置：优先取后台持久化文件，其次取专用环境变量，最后回退到系统默认参数。 */
export function readLlmConfig(): LlmConfig {
  const envOverride: Partial<LlmConfig> = {};
  if (process.env.LLM_BASE_URL) envOverride.baseUrl = process.env.LLM_BASE_URL;
  if (process.env.LLM_API_KEY) envOverride.apiKey = process.env.LLM_API_KEY;
  if (process.env.LLM_TEXT_MODEL) envOverride.textModel = process.env.LLM_TEXT_MODEL;
  if (process.env.LLM_IMAGE_MODEL) envOverride.imageModel = process.env.LLM_IMAGE_MODEL;
  if (process.env.LLM_VIDEO_MODEL) envOverride.videoModel = process.env.LLM_VIDEO_MODEL;

  let saved: Partial<LlmConfig> = {};
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        saved = parsed as Partial<LlmConfig>;
      }
    }
  } catch (error) {
    console.error('[llm-config] failed to read config file, using defaults:', error);
  }

  return {
    baseUrl: trimStr(saved.baseUrl, trimStr(envOverride.baseUrl, DEFAULT_LLM_CONFIG.baseUrl)),
    apiKey: trimStr(saved.apiKey, trimStr(envOverride.apiKey, DEFAULT_LLM_CONFIG.apiKey)),
    textModel: trimStr(saved.textModel, trimStr(envOverride.textModel, DEFAULT_LLM_CONFIG.textModel)),
    imageModel: trimStr(saved.imageModel, trimStr(envOverride.imageModel, DEFAULT_LLM_CONFIG.imageModel)),
    videoModel: trimStr(saved.videoModel, trimStr(envOverride.videoModel, DEFAULT_LLM_CONFIG.videoModel)),
  };
}

/** 保存配置（仅服务端调用）。 */
export function writeLlmConfig(next: Partial<LlmConfig>): LlmConfig {
  const current = readLlmConfig();
  const merged: LlmConfig = {
    baseUrl: trimStr(next.baseUrl, current.baseUrl),
    apiKey: trimStr(next.apiKey, current.apiKey),
    textModel: trimStr(next.textModel, current.textModel),
    imageModel: trimStr(next.imageModel, current.imageModel),
    videoModel: trimStr(next.videoModel, current.videoModel),
  };
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

/** 前端展示用：隐藏密钥中间部分，避免明文出现在页面。 */
export function maskApiKey(key: string): string {
  if (!key) return '';
  if (key.length <= 12) return `${key.slice(0, 3)}…${key.slice(-3)}`;
  return `${key.slice(0, 6)}…${key.slice(-6)}`;
}
