'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  LockKeyhole,
  Loader2,
  Save,
  FlaskConical,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  KeyRound,
  Server,
  Image as ImageIcon,
  Video,
  Type,
} from 'lucide-react';

interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  textModel: string;
  imageModel: string;
  videoModel: string;
}

type TestTarget = 'text' | 'image' | 'video';
type TestResult = { ok: boolean; status: number; detail: string } | null;

const EMPTY_CONFIG: LlmConfig = {
  baseUrl: '',
  apiKey: '',
  textModel: '',
  imageModel: '',
  videoModel: '',
};

export default function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [config, setConfig] = useState<LlmConfig>(EMPTY_CONFIG);
  const [configLoading, setConfigLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState<TestTarget | null>(null);
  const [testResults, setTestResults] = useState<Record<TestTarget, TestResult>>({
    text: null,
    image: null,
    video: null,
  });

  const loadConfig = useCallback(async () => {
    setConfigLoading(true);
    try {
      const res = await fetch('/api/admin/config', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as { config?: LlmConfig };
      if (data.config) setConfig(data.config);
    } catch {
      setNotice('读取配置失败，请刷新页面重试。');
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/session', { cache: 'no-store' });
        const data = (await res.json()) as { authenticated?: boolean };
        if (!active) return;
        if (data.authenticated) {
          setAuthenticated(true);
          await loadConfig();
        }
      } catch {
        // 忽略，交由登录流程处理
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadConfig]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setLoginError(data.error || '登录失败，请重试。');
        return;
      }
      setAuthenticated(true);
      setPassword('');
      await loadConfig();
    } catch {
      setLoginError('网络异常，请重试。');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setNotice(data.error || '保存失败。');
        return;
      }
      const data = (await res.json()) as { config?: LlmConfig };
      if (data.config) setConfig(data.config);
      setNotice('配置已保存，第 3 步的 AI 功能将立即使用新参数。');
    } catch {
      setNotice('保存失败，请检查网络。');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (target: TestTarget) => {
    setTesting(target);
    setTestResults((prev) => ({ ...prev, [target]: null }));
    try {
      const res = await fetch('/api/admin/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, config }),
      });
      const data = (await res.json()) as TestResult & { error?: string };
      if (!res.ok && data.error) {
        setTestResults((prev) => ({ ...prev, [target]: { ok: false, status: res.status, detail: data.error! } }));
      } else {
        setTestResults((prev) => ({ ...prev, [target]: data }));
      }
    } catch (error) {
      setTestResults((prev) => ({
        ...prev,
        [target]: { ok: false, status: 0, detail: error instanceof Error ? error.message : '请求失败' },
      }));
    } finally {
      setTesting(null);
    }
  };

  const updateField = (key: keyof LlmConfig, value: string) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  if (checking) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-900 text-white mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold text-slate-900">管理后台</h1>
            <p className="text-xs text-slate-500 mt-1">请输入管理员账号以继续</p>
          </div>
          <form
            onSubmit={handleLogin}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5" htmlFor="admin-user">
                管理员账号
              </label>
              <input
                id="admin-user"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-400"
                placeholder="请输入账号"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5" htmlFor="admin-pass">
                密码
              </label>
              <input
                id="admin-pass"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-slate-400"
                placeholder="请输入密码"
                required
              />
            </div>
            {loginError && (
              <p className="text-xs text-red-600 flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loggingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <LockKeyhole className="w-4 h-4" />}
              {loggingIn ? '正在登录…' : '登录'}
            </button>
          </form>
          <p className="text-center text-[11px] text-slate-400 mt-6">
            <Link href="/" className="hover:text-slate-600">返回首页</Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-slate-900 text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-900">管理后台 · 大模型参数配置</h1>
              <p className="text-xs text-slate-500 mt-0.5">配置保存后，第 3 步所有 AI 功能立即生效</p>
            </div>
          </div>
          <Link href="/" className="text-xs text-slate-500 hover:text-slate-800">返回首页</Link>
        </div>

        {notice && (
          <div className={`mb-5 flex items-start gap-2 rounded-lg border px-4 py-3 text-xs ${
            notice.includes('已保存') ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'
          }`}>
            {notice.includes('已保存') ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
            <span>{notice}</span>
          </div>
        )}

        {configLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-5">
                <Server className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-800">服务端点</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5" htmlFor="base-url">
                    API Base URL
                  </label>
                  <input
                    id="base-url"
                    type="url"
                    value={config.baseUrl}
                    onChange={(e) => updateField('baseUrl', e.target.value)}
                    placeholder="https://example.com/v1"
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-mono outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5" htmlFor="api-key">
                    API Key
                  </label>
                  <div className="relative">
                    <input
                      id="api-key"
                      type={showKey ? 'text' : 'password'}
                      value={config.apiKey}
                      onChange={(e) => updateField('apiKey', e.target.value)}
                      className="w-full px-3 py-2.5 pr-10 rounded-lg border border-slate-200 text-sm font-mono outline-none focus:border-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showKey ? '隐藏密钥' : '显示密钥'}
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    显示为掩码时直接保存即保留原密钥；如需更换请粘贴新值。
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-5">
                <KeyRound className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-800">模型配置</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1.5" htmlFor="text-model">
                    <Type className="w-3.5 h-3.5" /> 文本模型（第 3 步生成与精修使用）
                  </label>
                  <input
                    id="text-model"
                    type="text"
                    value={config.textModel}
                    onChange={(e) => updateField('textModel', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-mono outline-none focus:border-slate-400"
                    placeholder="agnes-3.0-flash"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1.5" htmlFor="image-model">
                    <ImageIcon className="w-3.5 h-3.5" /> 图片模型
                  </label>
                  <input
                    id="image-model"
                    type="text"
                    value={config.imageModel}
                    onChange={(e) => updateField('imageModel', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-mono outline-none focus:border-slate-400"
                    placeholder="agnes-image-2.1-flash"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1.5" htmlFor="video-model">
                    <Video className="w-3.5 h-3.5" /> 视频模型
                  </label>
                  <input
                    id="video-model"
                    type="text"
                    value={config.videoModel}
                    onChange={(e) => updateField('videoModel', e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-mono outline-none focus:border-slate-400"
                    placeholder="Agnes-Video-V2.0"
                  />
                </div>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-5">
                <FlaskConical className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-800">连通性测试</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {([
                  { key: 'text' as const, label: '测试文本模型', icon: Type },
                  { key: 'image' as const, label: '测试图片模型', icon: ImageIcon },
                  { key: 'video' as const, label: '测试视频模型', icon: Video },
                ]).map(({ key, label, icon: Icon }) => {
                  const result = testResults[key];
                  return (
                    <div key={key} className="border border-slate-200 rounded-lg p-3">
                      <button
                        type="button"
                        onClick={() => handleTest(key)}
                        disabled={testing !== null}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {testing === key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />}
                        {label}
                      </button>
                      {result && (
                        <p className={`mt-2 text-[11px] leading-relaxed break-all ${
                          result.ok ? 'text-emerald-700' : 'text-red-600'
                        }`}>
                          {result.ok ? <CheckCircle2 className="w-3 h-3 inline mr-1" /> : <XCircle className="w-3 h-3 inline mr-1" />}
                          HTTP {result.status} · {result.detail}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400 mt-3">
                测试使用当前表单中的参数（含未保存的修改），结果仅供参考，不会写入配置。
              </p>
            </section>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? '保存中…' : '保存配置'}
              </button>
              <span className="text-[11px] text-slate-400">配置持久化到数据目录，重启容器后仍然保留</span>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
