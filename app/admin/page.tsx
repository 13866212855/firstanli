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
  LogOut,
  RotateCcw,
  ClipboardList,
  SlidersHorizontal,
  Search,
  RefreshCw,
  Trash2,
  X,
  FileDown,
  Presentation,
} from 'lucide-react';
import type {
  CaseSubmissionRecord,
  SubmissionStatus,
} from '@/lib/submissions-store';
import {
  exportBasicInfoDocx,
  exportLessonDesignDocx,
  exportUnitPlanDocx,
  exportWorksheetDocx,
} from '@/lib/export-docx';
import { exportPptxDeck } from '@/lib/export-pptx';

interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  textModel: string;
  imageModel: string;
  videoModel: string;
}

interface SubmissionCounts {
  total: number;
  pending: number;
  approved: number;
  needsRevision: number;
  archived: number;
}

type AdminTab = 'submissions' | 'llm';
type TestTarget = 'text' | 'image' | 'video';
type TestResult = { ok: boolean; status: number; detail: string } | null;

const EMPTY_CONFIG: LlmConfig = {
  baseUrl: '',
  apiKey: '',
  textModel: '',
  imageModel: '',
  videoModel: '',
};

const EMPTY_COUNTS: SubmissionCounts = {
  total: 0,
  pending: 0,
  approved: 0,
  needsRevision: 0,
  archived: 0,
};

const STATUS_OPTIONS: SubmissionStatus[] = ['待审核', '初审通过', '需修改', '已归档'];

const STATUS_STYLE: Record<SubmissionStatus, string> = {
  待审核: 'border-amber-200 bg-amber-50 text-amber-800',
  初审通过: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  需修改: 'border-rose-200 bg-rose-50 text-rose-800',
  已归档: 'border-slate-200 bg-slate-100 text-slate-700',
};

const SESSION_STORAGE_KEY = 'firstanli_admin_token';

function readStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function adminFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = readStoredToken();
  const headers = new Headers(init.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(input, {
    ...init,
    credentials: 'same-origin',
    headers,
  });
}

export default function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('submissions');

  // LLM Config State
  const [config, setConfig] = useState<LlmConfig>(EMPTY_CONFIG);
  const [configLoading, setConfigLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState<TestTarget | null>(null);
  const [testResults, setTestResults] = useState<Record<TestTarget, TestResult>>({
    text: null,
    image: null,
    video: null,
  });

  // Submissions Management State
  const [records, setRecords] = useState<CaseSubmissionRecord[]>([]);
  const [counts, setCounts] = useState<SubmissionCounts>(EMPTY_COUNTS);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('全部');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Record Drawer/Modal State
  const [selected, setSelected] = useState<CaseSubmissionRecord | null>(null);
  const [editStatus, setEditStatus] = useState<SubmissionStatus>('待审核');
  const [editNote, setEditNote] = useState('');
  const [updatingRecord, setUpdatingRecord] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState(false);
  const [modalNotice, setModalNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [exportingKey, setExportingKey] = useState<string | null>(null);

  const loadConfig = useCallback(async () => {
    setConfigLoading(true);
    try {
      const res = await adminFetch('/api/admin/config', { cache: 'no-store' });
      if (res.status === 401) {
        writeStoredToken(null);
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as { config?: LlmConfig };
      if (data.config) setConfig(data.config);
    } catch {
      setNotice({ ok: false, text: '读取大模型配置失败，请刷新页面重试。' });
    } finally {
      setConfigLoading(false);
    }
  }, []);

  const loadSubmissions = useCallback(async (statusVal: string, qVal: string) => {
    setRecordsLoading(true);
    setRecordsError(null);
    try {
      const params = new URLSearchParams();
      if (statusVal && statusVal !== '全部') params.set('status', statusVal);
      if (qVal.trim()) params.set('q', qVal.trim());
      const res = await adminFetch(`/api/admin/submissions?${params.toString()}`, {
        cache: 'no-store',
      });
      if (res.status === 401) {
        writeStoredToken(null);
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as {
        records?: CaseSubmissionRecord[];
        counts?: SubmissionCounts;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || '读取申报记录失败。');
      }
      setRecords(Array.isArray(data.records) ? data.records : []);
      if (data.counts) setCounts(data.counts);
    } catch (err) {
      setRecordsError(err instanceof Error ? err.message : '读取申报记录失败。');
    } finally {
      setRecordsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetch('/api/admin/session', { cache: 'no-store' });
        const data = (await res.json()) as { authenticated?: boolean };
        if (!active) return;
        if (data.authenticated) {
          setAuthenticated(true);
          await Promise.all([loadConfig(), loadSubmissions('全部', '')]);
        } else {
          writeStoredToken(null);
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
  }, [loadConfig, loadSubmissions]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok) {
        setLoginError(data.error || '登录失败，请重试。');
        return;
      }
      if (data.token) {
        writeStoredToken(data.token);
      }
      setAuthenticated(true);
      setPassword('');
      await Promise.all([loadConfig(), loadSubmissions('全部', '')]);
    } catch {
      setLoginError('网络异常，请重试。');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await adminFetch('/api/admin/logout', { method: 'POST' }).catch(() => null);
    writeStoredToken(null);
    setAuthenticated(false);
    setSelected(null);
    setUsername('');
    setPassword('');
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await adminFetch('/api/admin/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setNotice({ ok: false, text: data.error || '保存失败。' });
        return;
      }
      const data = (await res.json()) as { config?: LlmConfig };
      if (data.config) setConfig(data.config);
      setNotice({ ok: true, text: '配置已保存，前台第 3 步全部 AI 生成与精修功能立即生效。' });
    } catch {
      setNotice({ ok: false, text: '保存失败，请检查网络连接。' });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    setResetting(true);
    setNotice(null);
    try {
      const res = await adminFetch('/api/admin/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetToDefault: true }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        config?: LlmConfig;
        error?: string;
      };
      if (!res.ok || !data.config) {
        setNotice({ ok: false, text: data.error || '恢复默认参数失败。' });
        return;
      }
      setConfig(data.config);
      setNotice({ ok: true, text: '已恢复系统默认大模型参数配置。' });
    } catch {
      setNotice({ ok: false, text: '恢复默认参数失败，请稍后重试。' });
    } finally {
      setResetting(false);
    }
  };

  const handleTest = async (target: TestTarget) => {
    setTesting(target);
    setTestResults((prev) => ({ ...prev, [target]: null }));
    try {
      const res = await adminFetch('/api/admin/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, config }),
      });
      const data = (await res.json()) as TestResult & { error?: string };
      if (!res.ok && data.error) {
        setTestResults((prev) => ({
          ...prev,
          [target]: { ok: false, status: res.status, detail: data.error! },
        }));
      } else {
        setTestResults((prev) => ({ ...prev, [target]: data }));
      }
    } catch (error) {
      setTestResults((prev) => ({
        ...prev,
        [target]: {
          ok: false,
          status: 0,
          detail: error instanceof Error ? error.message : '请求失败',
        },
      }));
    } finally {
      setTesting(null);
    }
  };

  const openDetailModal = (record: CaseSubmissionRecord) => {
    setSelected(record);
    setEditStatus(record.status);
    setEditNote(record.adminNote || '');
    setConfirmDelete(false);
    setModalNotice(null);
  };

  const handleSaveRecordProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setUpdatingRecord(true);
    setModalNotice(null);
    try {
      const res = await adminFetch(`/api/admin/submissions/${encodeURIComponent(selected.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editStatus,
          adminNote: editNote,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        record?: CaseSubmissionRecord;
        error?: string;
      };
      if (!res.ok || !data.record) {
        throw new Error(data.error || '更新处理状态失败。');
      }
      setSelected(data.record);
      setModalNotice({ ok: true, text: '审核状态与处理意见已保存。' });
      await loadSubmissions(statusFilter, searchQuery);
    } catch (err) {
      setModalNotice({
        ok: false,
        text: err instanceof Error ? err.message : '保存处理结果失败。',
      });
    } finally {
      setUpdatingRecord(false);
    }
  };

  const handleDeleteRecord = async () => {
    if (!selected) return;
    setDeletingRecord(true);
    setModalNotice(null);
    try {
      const res = await adminFetch(`/api/admin/submissions/${encodeURIComponent(selected.id)}`, {
        method: 'DELETE',
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || '删除记录失败。');
      }
      setSelected(null);
      await loadSubmissions(statusFilter, searchQuery);
    } catch (err) {
      setModalNotice({
        ok: false,
        text: err instanceof Error ? err.message : '删除记录失败。',
      });
    } finally {
      setDeletingRecord(false);
    }
  };

  const runAdminDownload = async (key: string, fn: () => Promise<void>) => {
    setExportingKey(key);
    try {
      await fn();
    } catch (err) {
      setModalNotice({
        ok: false,
        text: err instanceof Error ? err.message : '导出文件失败。',
      });
    } finally {
      setExportingKey(null);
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
            <h1 className="text-xl font-semibold text-slate-900">系统管理后台</h1>
            <p className="text-xs text-slate-500 mt-1">请输入管理员凭据以登录</p>
          </div>
          <form
            onSubmit={handleLogin}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm"
          >
            <div>
              <label
                className="block text-xs font-medium text-slate-600 mb-1.5"
                htmlFor="admin-user"
              >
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
              <label
                className="block text-xs font-medium text-slate-600 mb-1.5"
                htmlFor="admin-pass"
              >
                登录密码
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
              {loggingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LockKeyhole className="w-4 h-4" />
              )}
              {loggingIn ? '正在验证…' : '登录后台'}
            </button>
          </form>
          <p className="text-center text-[11px] text-slate-400 mt-6">
            <Link href="/" className="hover:text-slate-600">
              返回前台工作台
            </Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-slate-900 text-white shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-900">
                教学创新案例管理系统 · 后台控制台
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                统一处理前台教师提交的申报记录，并维护全局默认大模型服务参数
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              返回前台首页
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              退出登录
            </button>
          </div>
        </header>

        {/* Tabs */}
        <nav className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('submissions')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'submissions'
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            前台提交记录处理
            <span
              className={`ml-0.5 px-1.5 py-0.5 rounded text-[11px] font-mono-nums ${
                activeTab === 'submissions'
                  ? 'bg-slate-700 text-slate-100'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {counts.total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('llm')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'llm'
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            默认大模型参数配置
          </button>
        </nav>

        {/* Tab 1: Foreground Submissions */}
        {activeTab === 'submissions' && (
          <section className="space-y-5">
            {/* Status Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: '全部记录', filterValue: '全部', value: counts.total },
                { label: '待审核', filterValue: '待审核', value: counts.pending },
                { label: '初审通过', filterValue: '初审通过', value: counts.approved },
                { label: '需修改', filterValue: '需修改', value: counts.needsRevision },
                { label: '已归档', filterValue: '已归档', value: counts.archived },
              ].map((stat) => {
                const active = statusFilter === stat.filterValue;
                return (
                  <button
                    key={stat.filterValue}
                    type="button"
                    onClick={() => {
                      setStatusFilter(stat.filterValue);
                      loadSubmissions(stat.filterValue, searchQuery);
                    }}
                    className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                      active
                        ? 'border-sky-600 bg-sky-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs text-slate-500">{stat.label}</p>
                    <p className="text-2xl font-semibold text-slate-900 font-mono-nums mt-1">
                      {stat.value}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Search & Refresh Bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadSubmissions(statusFilter, searchQuery);
                }}
                className="flex-1 flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="按受理编号、教师姓名、学校或案例名称搜索…"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs outline-none focus:border-slate-400"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  查询
                </button>
              </form>

              <button
                type="button"
                onClick={() => loadSubmissions(statusFilter, searchQuery)}
                disabled={recordsLoading}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${recordsLoading ? 'animate-spin' : ''}`} />
                刷新记录
              </button>
            </div>

            {recordsError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 flex items-center gap-2">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{recordsError}</span>
              </div>
            )}

            {/* Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {recordsLoading ? (
                <div className="flex justify-center py-16">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                </div>
              ) : records.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-700">暂无符合条件的前台申报记录</p>
                  <p className="text-xs text-slate-500">
                    教师在前台第 4 步点击「提交案例申报记录」后，记录会实时显示在这里。
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                        <th className="py-3 px-4 whitespace-nowrap">受理编号 / 提交时间</th>
                        <th className="py-3 px-4">案例名称与课标主题</th>
                        <th className="py-3 px-4">申报教师与单位</th>
                        <th className="py-3 px-4 whitespace-nowrap">配套材料 / 专家评分</th>
                        <th className="py-3 px-4 whitespace-nowrap">处理状态</th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {records.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <p className="font-mono-nums font-semibold text-slate-900">{rec.id}</p>
                            <p className="text-[11px] text-slate-500 font-mono-nums mt-0.5">
                              {new Date(rec.createdAt).toLocaleString('zh-CN')}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 align-top max-w-xs">
                            <p className="font-medium text-slate-900 line-clamp-2">
                              {rec.caseTitle || '未命名案例'}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-1">
                              {rec.gradeBook} · {rec.topic}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 align-top">
                            <p className="font-medium text-slate-900">{rec.teacherName}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {rec.province}
                              {rec.city} · {rec.schoolName}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <p className="text-[11px] text-slate-600">
                              {[
                                rec.hasUnitPlan ? '单元' : null,
                                rec.hasLessonDesign ? '课时' : null,
                                rec.hasPptDeck ? '课件' : null,
                                rec.hasWorksheet ? '任务单' : null,
                              ]
                                .filter(Boolean)
                                .join(' / ') || '仅基础申报'}
                            </p>
                            <p className="text-[11px] text-slate-500 font-mono-nums mt-0.5">
                              {rec.expertScore !== null ? `评审 ${rec.expertScore} 分` : '未运行评审'}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded border text-[11px] font-medium ${
                                STATUS_STYLE[rec.status]
                              }`}
                            >
                              {rec.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openDetailModal(rec)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                            >
                              查看 / 处理
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Tab 2: Default LLM Parameters */}
        {activeTab === 'llm' && (
          <section className="max-w-3xl">
            {notice && (
              <div
                className={`mb-5 flex items-start gap-2 rounded-lg border px-4 py-3 text-xs ${
                  notice.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {notice.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{notice.text}</span>
              </div>
            )}

            {configLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              </div>
            ) : (
              <form onSubmit={handleSaveConfig} className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-5">
                    <Server className="w-4 h-4 text-slate-500" />
                    <h2 className="text-sm font-semibold text-slate-800">服务端点与鉴权</h2>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label
                        className="block text-xs font-medium text-slate-600 mb-1.5"
                        htmlFor="base-url"
                      >
                        API Base URL
                      </label>
                      <input
                        id="base-url"
                        type="url"
                        value={config.baseUrl}
                        onChange={(e) => updateField('baseUrl', e.target.value)}
                        placeholder="https://apihub.agnes-ai.com/v1"
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-mono outline-none focus:border-slate-400"
                      />
                    </div>
                    <div>
                      <label
                        className="block text-xs font-medium text-slate-600 mb-1.5"
                        htmlFor="api-key"
                      >
                        API Key
                      </label>
                      <div className="relative">
                        <input
                          id="api-key"
                          type={showKey ? 'text' : 'password'}
                          value={config.apiKey}
                          onFocus={(e) => {
                            if (config.apiKey.includes('…')) {
                              e.currentTarget.select();
                            }
                          }}
                          onChange={(e) => updateField('apiKey', e.target.value)}
                          placeholder="留空或保留掩码则保持原密钥不变"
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
                        显示为掩码时直接保存即保留原密钥；点击输入框可直接全选替换粘贴新密钥。
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-5">
                    <KeyRound className="w-4 h-4 text-slate-500" />
                    <h2 className="text-sm font-semibold text-slate-800">默认模型配置</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label
                        className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1.5"
                        htmlFor="text-model"
                      >
                        <Type className="w-3.5 h-3.5" /> 文本模型（必选 · 前台全部生成、精修与预审均使用此模型）
                      </label>
                      <input
                        id="text-model"
                        type="text"
                        value={config.textModel}
                        onChange={(e) => updateField('textModel', e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-mono outline-none focus:border-slate-400"
                        placeholder="agnes-2.5-flash"
                      />
                    </div>
                    <div>
                      <label
                        className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1.5"
                        htmlFor="image-model"
                      >
                        <ImageIcon className="w-3.5 h-3.5" /> 图片模型（可选 · 前台结构图由文本模型生成）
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
                      <label
                        className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1.5"
                        htmlFor="video-model"
                      >
                        <Video className="w-3.5 h-3.5" /> 视频模型（可选 · 仅用于网关测试）
                      </label>
                      <input
                        id="video-model"
                        type="text"
                        value={config.videoModel}
                        onChange={(e) => updateField('videoModel', e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-mono outline-none focus:border-slate-400"
                        placeholder="agnes-video-v2.0"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
                    提示：若使用 Google Gemini 官方免费密钥，免费层仅提供文本模型（如 <span className="font-mono">gemini-2.5-flash</span> / <span className="font-mono">gemini-4-hydrogen</span>），图片与视频生成模型属于付费计费接口；只要上方「文本模型」测试通过并点击「保存配置」，前台全套案例生成即可正常使用。
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-5">
                    <FlaskConical className="w-4 h-4 text-slate-500" />
                    <h2 className="text-sm font-semibold text-slate-800">参数连通性测试</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        { key: 'text' as const, label: '测试文本模型', icon: Type },
                        { key: 'image' as const, label: '测试图片模型', icon: ImageIcon },
                        { key: 'video' as const, label: '测试视频模型', icon: Video },
                      ] as const
                    ).map(({ key, label, icon: Icon }) => {
                      const result = testResults[key];
                      return (
                        <div key={key} className="border border-slate-200 rounded-lg p-3">
                          <button
                            type="button"
                            onClick={() => handleTest(key)}
                            disabled={testing !== null}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            {testing === key ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Icon className="w-3.5 h-3.5" />
                            )}
                            {label}
                          </button>
                          {result && (
                            <p
                              className={`mt-2 text-[11px] leading-relaxed break-all ${
                                result.ok ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {result.ok ? (
                                <CheckCircle2 className="w-3 h-3 inline mr-1" />
                              ) : (
                                <XCircle className="w-3 h-3 inline mr-1" />
                              )}
                              HTTP {result.status} · {result.detail}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-3">
                    测试直接针对当前表单参数发起验证（含未保存的修改），确认可用后请点击下方「保存配置」。
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={saving || resetting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {saving ? '保存中…' : '保存配置'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    disabled={saving || resetting}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {resetting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5" />
                    )}
                    恢复默认参数
                  </button>
                  <span className="text-[11px] text-slate-400">
                    配置持久化至服务端数据目录，容器重启后仍有效
                  </span>
                </div>
              </form>
            )}
          </section>
        )}
      </div>

      {/* Submission Record Inspection & Processing Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono-nums font-semibold text-sky-700">
                    {selected.id}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-medium ${
                      STATUS_STYLE[selected.status]
                    }`}
                  >
                    {selected.status}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-slate-900 mt-1 break-words">
                  {selected.caseTitle || '未命名案例'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="关闭窗口"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {modalNotice && (
                <div
                  className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 ${
                    modalNotice.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {modalNotice.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{modalNotice.text}</span>
                </div>
              )}

              {/* Teacher & Case Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <span className="text-slate-500">申报教师：</span>
                  <span className="font-medium text-slate-900">
                    {selected.teacherName}（{selected.jobTitle || '未填职称'}）
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">工作单位：</span>
                  <span className="font-medium text-slate-900">
                    {selected.province}
                    {selected.city} · {selected.schoolName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">联系方式：</span>
                  <span className="font-mono-nums text-slate-800">
                    {selected.phone || '未填电话'} / {selected.email || '未填邮箱'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">教材与年级：</span>
                  <span className="text-slate-800">
                    {selected.textbookVersion} · {selected.gradeBook} · {selected.topic}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500">单元与课时：</span>
                  <span className="text-slate-800">
                    {selected.unitName || '未填单元'} / {selected.lessonName || '未填课时'}
                  </span>
                </div>
                {selected.snapshot.inspiration.coreIdea && (
                  <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                    <p className="text-slate-500 mb-1">教学创新构想摘要：</p>
                    <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {selected.snapshot.inspiration.coreIdea}
                    </p>
                  </div>
                )}
              </div>

              {/* Expert Review Snapshot */}
              {selected.snapshot.expertReview && (
                <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-800">AI 教研专家模拟初评</h3>
                    <span className="font-mono-nums font-semibold text-sky-700">
                      综合得分：{selected.snapshot.expertReview.totalScore} / 100
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    {selected.snapshot.expertReview.overallVerdict}
                  </p>
                </div>
              )}

              {/* Export Attachments from Snapshot */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-2.5">
                <h3 className="font-semibold text-slate-800">导出该条申报材料核查</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={exportingKey !== null}
                    onClick={() =>
                      runAdminDownload('basic', () =>
                        exportBasicInfoDocx(
                          selected.snapshot.basicInfo,
                          selected.snapshot.inspiration
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-sky-600" />
                    基本信息表.docx
                  </button>
                  <button
                    type="button"
                    disabled={!selected.snapshot.unitPlan || exportingKey !== null}
                    onClick={() =>
                      selected.snapshot.unitPlan &&
                      runAdminDownload('unit', () =>
                        exportUnitPlanDocx(
                          selected.snapshot.basicInfo,
                          selected.snapshot.inspiration,
                          selected.snapshot.unitPlan!
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-sky-600" />
                    单元整体规划.docx
                  </button>
                  <button
                    type="button"
                    disabled={!selected.snapshot.lessonDesign || exportingKey !== null}
                    onClick={() =>
                      selected.snapshot.lessonDesign &&
                      runAdminDownload('lesson', () =>
                        exportLessonDesignDocx(
                          selected.snapshot.basicInfo,
                          selected.snapshot.inspiration,
                          selected.snapshot.lessonDesign!
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-sky-600" />
                    课时教学设计.docx
                  </button>
                  <button
                    type="button"
                    disabled={!selected.snapshot.pptDeck || exportingKey !== null}
                    onClick={() =>
                      selected.snapshot.pptDeck &&
                      runAdminDownload('ppt', () =>
                        exportPptxDeck(
                          selected.snapshot.basicInfo,
                          selected.snapshot.inspiration,
                          selected.snapshot.pptDeck!
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <Presentation className="w-3.5 h-3.5 text-sky-600" />
                    教学课件.pptx
                  </button>
                  <button
                    type="button"
                    disabled={!selected.snapshot.worksheet || exportingKey !== null}
                    onClick={() =>
                      selected.snapshot.worksheet &&
                      runAdminDownload('ws', () =>
                        exportWorksheetDocx(
                          selected.snapshot.basicInfo,
                          selected.snapshot.inspiration,
                          selected.snapshot.worksheet!
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-sky-600" />
                    学习任务单.docx
                  </button>
                </div>
              </div>

              {/* Admin Processing Form */}
              <form onSubmit={handleSaveRecordProcess} className="space-y-3 pt-1">
                <div>
                  <label className="block font-medium text-slate-700 mb-1.5">审核处理状态</label>
                  <div className="flex flex-wrap gap-2">
                    {STATUS_OPTIONS.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setEditStatus(st)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                          editStatus === st
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    className="block font-medium text-slate-700 mb-1.5"
                    htmlFor="admin-note-input"
                  >
                    审核意见 / 备注说明
                  </label>
                  <textarea
                    id="admin-note-input"
                    rows={3}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="填写初审建议、格式核验意见或归档说明…"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs outline-none focus:border-slate-400"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                  <div>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-medium hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        删除记录
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-red-700 font-medium">确认永久删除该记录？</span>
                        <button
                          type="button"
                          disabled={deletingRecord}
                          onClick={handleDeleteRecord}
                          className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingRecord ? '删除中…' : '确认删除'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                        >
                          取消
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={updatingRecord}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                  >
                    {updatingRecord ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    {updatingRecord ? '保存中…' : '保存处理结果'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
