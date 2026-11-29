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
  apiKey: 'sk-0szOtIH4n8CsswpbVVCPU4S5yZI0miJNMjI2of1z6hNdOPno',
  textModel: 'agnes-3.0-flash',
  imageModel: 'agnes-image-2.1-flash',
  videoModel: 'Agnes-Video-V2.0',
};

const CONFIG_DIR = path.join(process.cwd(), 'data');
const CONFIG_FILE = path.join(CONFIG_DIR, 'llm-config.json');

const trimStr = (v: unknown, fallback: string): string =>
  typeof v === 'string' && v.trim() ? v.trim() : fallback;

/** 读取配置；文件不存在时回退到默认值，并允许环境变量覆盖（便于本地开发）。 */
export function readLlmConfig(): LlmConfig {
  const envOverride: Partial<LlmConfig> = {};
  if (process.env.GEMINI_API_KEY) envOverride.apiKey = process.env.GEMINI_API_KEY;
  if (process.env.GEMINI_MODEL) envOverride.textModel = process.env.GEMINI_MODEL;
  if (process.env.LLM_BASE_URL) envOverride.baseUrl = process.env.LLM_BASE_URL;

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
    imageModel: trimStr(saved.imageModel, DEFAULT_LLM_CONFIG.imageModel),
    videoModel: trimStr(saved.videoModel, DEFAULT_LLM_CONFIG.videoModel),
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
