'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertOctagon,
  Loader2,
  ClipboardCheck,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Archive,
  Sparkles,
} from 'lucide-react';
import {
  ExpertReviewData,
  LessonDesignData,
  PptDeckData,
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  WorksheetData,
} from '@/types/case-study';
import { isReviewTargetTab } from '@/lib/ai-validate';
import { exportAllMaterialsZip } from '@/lib/export-zip';

interface Props {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  unitPlan: UnitPlanData | null;
  lessonDesign: LessonDesignData | null;
  pptDeck: PptDeckData | null;
  worksheet: WorksheetData | null;
  data: ExpertReviewData | null;
  /** 预审后材料已被修改，报告可能已不再反映当前材料 */
  isStale: boolean;
  onRunReview: () => void;
  isReviewing: boolean;
  isBusy: boolean;
  optimizingIndex: number | null;
  optimizedSummaries: Record<number, string>;
  onOptimizeDimension: (
    dimIndex: number,
    dim: ExpertReviewData['dimensions'][number]
  ) => void;
  onJumpToTab: (tab: 'tab2' | 'tab3' | 'tab4' | 'tab5') => void;
}

export default function Tab6ExpertReview({
  basicInfo,
  inspiration,
  unitPlan,
  lessonDesign,
  pptDeck,
  worksheet,
  data,
  isStale,
  onRunReview,
  isReviewing,
  isBusy,
  optimizingIndex,
  optimizedSummaries,
  onOptimizeDimension,
  onJumpToTab,
}: Props) {
  const [bundling, setBundling] = useState(false);
  const [bundleNotice, setBundleNotice] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const handleBundleDownload = async () => {
    setBundling(true);
    setBundleNotice(null);
    try {
      const result = await exportAllMaterialsZip({
        basicInfo,
        inspiration,
        unitPlan,
        lessonDesign,
        pptDeck,
        worksheet,
        expertReview: data,
      });
      setBundleNotice({
        ok: true,
        text: `已一键打包下载 ${result.count} 份已生成材料（${result.zipFilename}）。提示：正式上传至官方征集平台时，请先解压再逐个上传独立文件。`,
      });
    } catch (err) {
      setBundleNotice({
        ok: false,
        text:
          err instanceof Error
            ? `打包下载失败：${err.message}`
            : '打包下载失败，请稍后重试。',
      });
    } finally {
      setBundling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            AI 专家预审与 100 分自检报告（对齐官方《遴选标准》）
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            严格对照 5 条初审一票否决红线与复审 100 分评分细则，审查当前全套材料的质量与合规性。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleBundleDownload}
            disabled={bundling}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {bundling ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                正在打包压缩...
              </>
            ) : (
              <>
                <Archive className="w-4 h-4 text-sky-600" />
                一键打包下载所有材料
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onRunReview}
            disabled={isBusy}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isReviewing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                专家组正在逐项核验...
              </>
            ) : (
              <>
                <ClipboardCheck className="w-4 h-4" />
                {data ? '重新模拟专家打分' : '立即开始模拟专家打分'}
              </>
            )}
          </button>
        </div>
      </div>

      {bundleNotice && (
        <div
          className={`rounded-xl border p-4 flex items-start justify-between gap-3 text-xs ${
            bundleNotice.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {bundleNotice.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span className="leading-relaxed">{bundleNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBundleNotice(null)}
            className="text-slate-500 hover:text-slate-800 shrink-0 cursor-pointer"
          >
            关闭
          </button>
        </div>
      )}

      {isStale && data && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
          <RefreshCw className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">材料已修改，当前预审报告可能已过期</p>
            <p className="text-xs text-amber-800 mt-0.5">
              单元整体规划、课时教学设计、课件或任务单在本次预审之后被重新优化过，建议重新运行一次专家预审以验证最新得分提升。
            </p>
          </div>
          <button
            type="button"
            onClick={onRunReview}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            立即重新预审
          </button>
        </div>
      )}

      {!data ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <ShieldCheck className="w-10 h-10 text-sky-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">
            建议在精修完单元规划、课时设计与课件后运行一次专家预审
          </p>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            系统将为您核查 5 条一票否决红线、验证“学生动手实践 ≥ 50%”与“专题五 AI 伦理合规反射”，并按 100 分制逐维打分。
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Score Overview & Verdict */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 flex flex-col items-center justify-center p-5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-1">复审标准综合预估得分</p>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold text-sky-700 font-mono-nums">
                  {data.totalScore}
                </span>
                <span className="text-sm text-slate-500 font-mono-nums">/ 100 分</span>
              </div>
              <div className="mt-3 flex flex-col items-center gap-1 text-xs">
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    data.handsOnRatioVerified ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {data.handsOnRatioVerified ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertOctagon className="w-3.5 h-3.5" />
                  )}
                  {data.handsOnMinutesSummary}
                </span>
              </div>
            </div>

            <div className="md:col-span-8 space-y-3">
              <h4 className="text-sm font-semibold text-slate-900">主审专家综合评语</h4>
              <p className="text-sm text-slate-700 leading-relaxed">{data.overallVerdict}</p>
              {data.priorityActions.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-800 mb-1.5">优先修改建议：</p>
                  <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                    {data.priorityActions.map((act, idx) => (
                      <li key={idx}>{act}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* 5 Red-Line Checks */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h4 className="text-sm font-semibold text-slate-900">
              一、初审 5 条“一票否决”红线核查
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.redLineChecks.map((check, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-lg border ${
                    check.passed
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-300 bg-rose-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-slate-900">{check.name}</span>
                    {check.passed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        通过
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 shrink-0">
                        <XCircle className="w-3.5 h-3.5" />
                        风险项
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{check.finding}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 100-Point Dimensions */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h4 className="text-sm font-semibold text-slate-900">
              二、复审 100 分分项评分与修改建议
            </h4>
            <div className="space-y-3">
              {data.dimensions.map((dim, idx) => {
                const ratio = Math.round((dim.score / Math.max(dim.maxScore, 1)) * 100);
                const targetTab = isReviewTargetTab(dim.targetTab) ? dim.targetTab : 'tab3';
                const isOptimizingThis = optimizingIndex === idx;
                const optimizedMsg = optimizedSummaries[idx];
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-slate-900">{dim.name}</span>
                        <span className="text-xs font-semibold text-sky-700 font-mono-nums">
                          {dim.score} / {dim.maxScore} 分（{ratio}%）
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onJumpToTab(targetTab)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          前往对应标签页精修
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOptimizeDimension(idx, dim)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isOptimizingThis ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              正在针对建议优化...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              针对专家建议进行AI优化
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-600 rounded-full"
                        style={{ width: `${Math.min(100, ratio)}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                      <div>
                        <span className="font-semibold text-emerald-800">亮点肯定：</span>
                        <span className="text-slate-700">{dim.strengths}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-amber-800">打磨建议：</span>
                        <span className="text-slate-700">{dim.suggestions}</span>
                      </div>
                    </div>

                    {optimizedMsg && (
                      <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>
                            <strong>已完成 AI 优化：</strong>
                            {optimizedMsg}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onJumpToTab(targetTab)}
                            className="px-2.5 py-1 rounded border border-emerald-300 bg-white text-emerald-800 font-medium hover:bg-emerald-50 whitespace-nowrap cursor-pointer"
                          >
                            查看修改内容
                          </button>
                          <button
                            type="button"
                            onClick={onRunReview}
                            disabled={isBusy}
                            className="px-2.5 py-1 rounded bg-emerald-700 text-white font-medium hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                          >
                            重新打分验证
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
