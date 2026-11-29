'use client';

import React, { useState } from 'react';
import {
  Presentation,
  RefreshCw,
  Loader2,
  Image as ImageIcon,
  MessageSquareText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  PptDeckData,
  TeacherBasicInfo,
  TeachingInspiration,
  buildOfficialFilenames,
} from '@/types/case-study';
import { exportPptxDeck } from '@/lib/export-pptx';
import ExportErrorBanner from '@/components/ExportErrorBanner';
import { useExportAction } from '@/hooks/use-export-action';

interface Props {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  data: PptDeckData | null;
  onChange: (updated: PptDeckData) => void;
  onRegenerate: () => void;
  isGenerating: boolean;
}

export default function Tab4PptBuilder({
  basicInfo,
  inspiration,
  data,
  onChange,
  onRegenerate,
  isGenerating,
}: Props) {
  const [activeIdx, setActiveIdx] = useState(0);
  const exportAction = useExportAction();

  if (!data || !data.slides.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <p className="text-base font-semibold text-slate-900">尚未生成《课时教学课件》</p>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          点击下方按钮，AI 将生成 12 页精炼视觉课件大纲、配图建议框与逐页演讲者备注（拒绝教案文字搬家）。
        </p>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
        >
          {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          生成 PPT 课件与任务单
        </button>
      </div>
    );
  }

  const safeIdx = Math.min(activeIdx, data.slides.length - 1);
  const current = data.slides[safeIdx];
  const filenames = buildOfficialFilenames(basicInfo, inspiration);

  const updateCurrentSlide = (patch: Partial<typeof current>) => {
    const nextSlides = [...data.slides];
    nextSlides[safeIdx] = { ...nextSlides[safeIdx], ...patch };
    onChange({ ...data, slides: nextSlides });
  };

  return (
    <div className="space-y-6">
      {exportAction.error && (
        <ExportErrorBanner message={exportAction.error} onClose={exportAction.clearError} />
      )}
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900 truncate">
            《课时教学课件》制作与导出（对齐模板 3 · 共 {data.slides.length} 页）
          </h3>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            文件名：{filenames.pptPptx} · 16:9 宽屏高对比度排版，每页均含教师演讲者备注
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            重新生成
          </button>
          <button
            type="button"
            disabled={exportAction.busy}
            onClick={() => exportAction.run(() => exportPptxDeck(basicInfo, inspiration, data))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {exportAction.busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Presentation className="w-4 h-4" />
            )}
            导出真实 PPTX 课件
          </button>
        </div>
      </div>

      {/* Two-Column Slide Deck Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Slide Outline List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-3 space-y-1.5 max-h-[680px] overflow-y-auto">
          <p className="px-2 py-1 text-xs font-semibold text-slate-500">
            幻灯片大纲（点击切换精修）
          </p>
          {data.slides.map((s, idx) => {
            const active = idx === safeIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-sky-600 bg-sky-50/70'
                    : 'border-transparent hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-0.5">
                  <span className="font-mono-nums">P{String(s.slideNumber).padStart(2, '0')}</span>
                  <span>{s.layoutType}</span>
                </div>
                <p
                  className={`text-xs font-semibold truncate ${
                    active ? 'text-sky-900' : 'text-slate-800'
                  }`}
                >
                  {s.title}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right 16:9 Stage Preview & Inline Editor */}
        <div className="lg:col-span-8 space-y-4">
          {/* Simulated 16:9 Slide Visual */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700">
                第 {current.slideNumber} / {data.slides.length} 页 · {current.layoutType}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeIdx === 0}
                  onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                  className="p-1 rounded border border-slate-200 bg-white text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                  aria-label="上一页"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={safeIdx === data.slides.length - 1}
                  onClick={() => setActiveIdx((i) => Math.min(data.slides.length - 1, i + 1))}
                  className="p-1 rounded border border-slate-200 bg-white text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                  aria-label="下一页"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {safeIdx === 0 || current.layoutType === '封面页' ? (
              <div className="aspect-video bg-slate-900 text-white p-8 sm:p-10 flex flex-col justify-center relative">
                <div className="absolute left-0 top-0 bottom-0 w-3 bg-sky-600" />
                <p className="text-xs sm:text-sm font-semibold text-sky-400 mb-3">
                  {basicInfo.textbookVersion} {basicInfo.gradeBook} · {basicInfo.topic}
                </p>
                <h4 className="text-xl sm:text-3xl font-bold leading-snug mb-3">
                  {current.title}
                </h4>
                <p className="text-sm sm:text-base text-slate-300 mb-6">{current.subtitle}</p>
                <div className="w-32 h-0.5 bg-sky-500 mb-4" />
                <p className="text-xs sm:text-sm text-slate-200">
                  授课教师：{basicInfo.teacherName || '教师姓名'} · {basicInfo.schoolName}
                </p>
              </div>
            ) : (
              <div className="aspect-video bg-slate-50 p-5 sm:p-7 flex flex-col justify-between">
                <div>
                  <div className="pb-3 mb-4 border-b border-slate-200">
                    <p className="text-[11px] font-semibold text-sky-600">
                      {current.layoutType}
                    </p>
                    <h4 className="text-lg sm:text-xl font-bold text-slate-900">
                      {current.title}
                    </h4>
                    {current.subtitle && (
                      <p className="text-xs font-medium text-teal-700 mt-0.5">
                        {current.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-7 space-y-2">
                      {current.bulletPoints.map((bp, bIdx) => (
                        <div
                          key={bIdx}
                          className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-slate-800"
                        >
                          <span className="w-5 h-5 rounded bg-sky-100 text-sky-700 font-bold text-xs flex items-center justify-center shrink-0 font-mono-nums">
                            {bIdx + 1}
                          </span>
                          <span>{bp}</span>
                        </div>
                      ))}
                    </div>

                    <div className="md:col-span-5 flex flex-col gap-3">
                      <div className="bg-white border border-sky-200 rounded-lg p-3 text-xs">
                        <p className="font-semibold text-sky-800 mb-1">图示 / 任务布局提示</p>
                        <p className="text-slate-600 leading-relaxed">{current.visualHint}</p>
                      </div>
                      <div className="flex-1 bg-sky-50/70 border border-dashed border-sky-300 rounded-lg p-3 flex flex-col items-center justify-center text-center">
                        <ImageIcon className="w-5 h-5 text-sky-600 mb-1" />
                        <p className="text-[11px] font-semibold text-sky-900">配图建议占位框</p>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                          {current.imagePlaceholderDesc}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Inline Slide Editor */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h5 className="text-sm font-semibold text-slate-900">编辑当前幻灯片内容与备注</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">主标题</label>
                <input
                  type="text"
                  value={current.title}
                  onChange={(e) => updateCurrentSlide({ title: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">副标题</label>
                <input
                  type="text"
                  value={current.subtitle}
                  onChange={(e) => updateCurrentSlide({ subtitle: e.target.value })}
                  className="w-full px-3 py-2 text-xs text-slate-900 rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  核心要点（每行一条，精炼提示词）
                </label>
                <textarea
                  rows={4}
                  value={current.bulletPoints.join('\n')}
                  onChange={(e) =>
                    updateCurrentSlide({ bulletPoints: e.target.value.split('\n') })
                  }
                  className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  配图建议占位框说明
                </label>
                <textarea
                  rows={4}
                  value={current.imagePlaceholderDesc}
                  onChange={(e) =>
                    updateCurrentSlide({ imagePlaceholderDesc: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1">
                <MessageSquareText className="w-3.5 h-3.5 text-sky-600" />
                演讲者备注（含课堂教师引导语，将写入 PPTX 备注栏）
              </label>
              <textarea
                rows={3}
                value={current.speakerNotes}
                onChange={(e) => updateCurrentSlide({ speakerNotes: e.target.value })}
                className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
