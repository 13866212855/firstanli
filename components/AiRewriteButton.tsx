'use client';

import React, { useState } from 'react';
import { Sparkles, Loader2, Check, X } from 'lucide-react';
import { postJson } from '@/lib/client-ai';

interface Props {
  sectionName: string;
  currentContent: string;
  contextSummary: string;
  onApply: (rewrittenText: string) => void;
}

const QUICK_INSTRUCTIONS = [
  '语言更凝练专业，对齐2022版课标',
  '更贴合乡镇/普通中学机房硬件条件',
  '增加具体师生互动与实践细节',
];

export default function AiRewriteButton({
  sectionName,
  currentContent,
  contextSummary,
  onApply,
}: Props) {
  const [open, setOpen] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRewrite = async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await postJson<{ rewrittenText: string }>(
        '/api/ai/rewrite-section',
        { sectionName, currentContent, instruction, contextSummary },
        '局部重写'
      );
      if (json.rewrittenText) {
        onApply(json.rewrittenText);
        setOpen(false);
        setInstruction('');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '重写请求失败');
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-sky-200 bg-sky-50/80 text-sky-800 text-xs font-medium hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Sparkles className="w-3 h-3" />
        局部 AI 重写
      </button>
    );
  }

  return (
    <div className="mt-2 p-3 rounded-lg border border-sky-200 bg-sky-50/50 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-sky-900">
          AI 局部精修：{sectionName}
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-slate-400 hover:text-slate-600 cursor-pointer"
          aria-label="关闭"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_INSTRUCTIONS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setInstruction(chip)}
            className="px-2 py-1 text-[11px] rounded border border-sky-200 bg-white text-slate-700 hover:border-sky-400 cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !loading) {
              e.preventDefault();
              handleRewrite();
            }
          }}
          placeholder="输入修改要求（留空则默认按课标规范润色，回车直接提交）"
          className="flex-1 px-3 py-1.5 text-xs rounded-md border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-sky-600"
        />
        <button
          type="button"
          onClick={handleRewrite}
          disabled={loading || !currentContent.trim()}
          title={currentContent.trim() ? undefined : '当前内容为空，无法重写'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Check className="w-3.5 h-3.5" />
          )}
          确认重写
        </button>
      </div>

      {error && <p className="text-xs text-rose-700">{error}</p>}
    </div>
  );
}
