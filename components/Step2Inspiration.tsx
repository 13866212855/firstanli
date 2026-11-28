'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  Wand2,
  Loader2,
  Sparkles,
  BookOpen,
  Cpu,
  CheckCircle2,
} from 'lucide-react';
import {
  PRESET_TEMPLATES,
  PresetCaseTemplate,
  TeacherBasicInfo,
  TeachingInspiration,
} from '@/types/case-study';

interface Props {
  basicInfo: TeacherBasicInfo;
  data: TeachingInspiration;
  onChange: (updated: TeachingInspiration) => void;
  onApplyPreset: (preset: PresetCaseTemplate) => void;
  onBack: () => void;
  onGenerateAll: () => void;
  isGenerating: boolean;
}

const HARDWARE_CHIPS = [
  '普通微机室（Python 3 环境）',
  '掌控板 + 温湿度/光敏传感器（每2人1套）',
  'Arduino 开源硬件实验箱',
  '浏览器在线 AI 图像/文本训练平台',
  '无实体硬件（使用在线物联网/电路仿真平台）',
];

export default function Step2Inspiration({
  basicInfo,
  data,
  onChange,
  onApplyPreset,
  onBack,
  onGenerateAll,
  isGenerating,
}: Props) {
  const [polishingTitle, setPolishingTitle] = useState(false);
  const [titleOptions, setTitleOptions] = useState<{ title: string; reason: string }[]>([]);
  const [expandingIdea, setExpandingIdea] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const update = <K extends keyof TeachingInspiration>(key: K, value: TeachingInspiration[K]) => {
    onChange({ ...data, [key]: value });
  };

  const handlePolishTitle = async () => {
    setPolishingTitle(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/polish-title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'polish-title',
          basicInfo,
          inspiration: data,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '标题润色失败');
      setTitleOptions(json.suggestions || []);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : '请求失败');
    } finally {
      setPolishingTitle(false);
    }
  };

  const handleExpandIdea = async () => {
    setExpandingIdea(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/polish-title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'expand-idea',
          basicInfo,
          inspiration: data,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '构想扩写失败');
      onChange({
        ...data,
        coreIdea: json.expandedCoreIdea || data.coreIdea,
        studentObservation: json.expandedStudentObservation || data.studentObservation,
      });
    } catch (e) {
      setAiError(e instanceof Error ? e.message : '请求失败');
    } finally {
      setExpandingIdea(false);
    }
  };

  const canGenerate =
    data.unitName.trim().length > 0 &&
    data.lessonName.trim().length > 0 &&
    data.caseTitle.trim().length > 0 &&
    data.coreIdea.trim().length > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">第 2 步 · 教学构想与真实学情</p>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            教学灵感与真实学情输入
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            只需填写简短教学要点，系统将结合 {basicInfo.textbookVersion} {basicInfo.gradeBook}（{basicInfo.topic}）为您智能延展全套参赛材料。
          </p>
        </div>
      </div>

      {/* Quick Presets */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BookOpen className="w-4 h-4 text-sky-600" />
            <span>典型乡镇/普通中学教学创新案例范例（一键代入参考）</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PRESET_TEMPLATES.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className="text-left p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-sky-50/60 hover:border-sky-300 transition-colors cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-900 mb-1">{preset.label}</p>
              <p className="text-[11px] text-slate-500">
                {preset.textbookVersion} · {preset.gradeBook} · {preset.topic}
              </p>
            </button>
          ))}
        </div>
      </section>

      {aiError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {aiError}
        </div>
      )}

      {/* Main Input Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              单元名称 <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={data.unitName}
              onChange={(e) => update('unitName', e.target.value)}
              placeholder="例如：第三单元 智能家居与物联网"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              精选课时名称 <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={data.lessonName}
              onChange={(e) => update('lessonName', e.target.value)}
              placeholder="例如：第2课 室内环境自动调节"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>
        </div>

        {/* Case Title + AI Polish */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label className="text-xs font-medium text-slate-700">
              参赛案例名称 <span className="text-rose-600">*</span>
            </label>
            <button
              type="button"
              onClick={handlePolishTitle}
              disabled={polishingTitle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 text-xs font-medium hover:bg-sky-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {polishingTitle ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              AI 润色亮眼标题
            </button>
          </div>
          <input
            type="text"
            value={data.caseTitle}
            onChange={(e) => update('caseTitle', e.target.value)}
            placeholder="点击右上角按钮可基于教学构想生成4个推荐标题"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
          />

          {titleOptions.length > 0 && (
            <div className="mt-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <p className="text-xs font-medium text-slate-700">
                点击选用推荐参赛标题：
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {titleOptions.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => update('caseTitle', opt.title)}
                    className="text-left p-2.5 rounded-lg border border-slate-200 bg-white hover:border-sky-500 hover:bg-sky-50/40 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-slate-900">{opt.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{opt.reason}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Hardware / Software Environment */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5">
            <Cpu className="w-3.5 h-3.5 text-slate-500" />
            学校软硬件条件（确保方案贴合实际、可落地可复制）
          </label>
          <textarea
            rows={2}
            value={data.hardwareEnv}
            onChange={(e) => update('hardwareEnv', e.target.value)}
            placeholder="例如：普通微机室（Python环境）、2人1套掌控板、或纯浏览器在线AI/仿真平台..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {HARDWARE_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  update(
                    'hardwareEnv',
                    data.hardwareEnv ? `${data.hardwareEnv}；${chip}` : chip
                  )
                }
                className="px-2.5 py-1 text-xs rounded border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              >
                + {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Core Idea + AI Expand */}
        <div className="pt-2 border-t border-slate-100 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              用 3~5 句话简述构想即可，也可点击右侧按钮由 AI 帮您扩写为规范教学语言
            </p>
            <button
              type="button"
              onClick={handleExpandIdea}
              disabled={expandingIdea}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 text-xs font-medium hover:bg-sky-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {expandingIdea ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              AI 一键扩写构想与学情
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              核心教学构想 / 创新想法 <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={4}
              value={data.coreIdea}
              onChange={(e) => update('coreIdea', e.target.value)}
              placeholder="简述想解决什么真实教学痛点、核心任务怎么设计、学生将动手完成什么作品..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              真实试讲观察与学生情况（确保案例“源于真实教学实践”）
            </label>
            <textarea
              rows={3}
              value={data.studentObservation}
              onChange={(e) => update('studentObservation', e.target.value)}
              placeholder="简述学生已知基础、常见理解卡点、试讲时学生的真实反应或亮点产出..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>
        </div>
      </section>

      {/* Navigation & Generate CTA */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          返回第 1 步
        </button>

        <button
          type="button"
          onClick={onGenerateAll}
          disabled={!canGenerate || isGenerating}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              正在分模块智能生成整套材料...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              一键生成全套参赛材料（进入第 3 步精修）
            </>
          )}
        </button>
      </div>
    </div>
  );
}
