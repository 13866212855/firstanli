'use client';

import React, { useState } from 'react';
import {
  FileDown,
  Printer,
  Presentation,
  ImageDown,
  CheckSquare,
  Square,
  ExternalLink,
  ArrowLeft,
  AlertCircle,
  Loader2,
  Send,
  CheckCircle2,
} from 'lucide-react';
import {
  ExpertReviewData,
  LessonDesignData,
  PptDeckData,
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  WorksheetData,
  buildOfficialFilenames,
} from '@/types/case-study';
import {
  exportBasicInfoDocx,
  exportLessonDesignDocx,
  exportUnitPlanDocx,
  exportWorksheetDocx,
} from '@/lib/export-docx';
import { exportPptxDeck } from '@/lib/export-pptx';
import {
  downloadBlackboardDiagramJpg,
  downloadUnitDiagramJpg,
} from '@/lib/diagram-export';
import { PrintDocType } from '@/components/PrintPreviewModal';
import ExportErrorBanner from '@/components/ExportErrorBanner';
import { useExportAction } from '@/hooks/use-export-action';
import type { WorkspaceTabId } from '@/components/Step3Workspace';

interface Props {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  unitPlan: UnitPlanData | null;
  lessonDesign: LessonDesignData | null;
  pptDeck: PptDeckData | null;
  worksheet: WorksheetData | null;
  expertReview: ExpertReviewData | null;
  onOpenPrint: (type: PrintDocType) => void;
  onBackToStep3: () => void;
  onJumpToStep3Tab: (tab: WorkspaceTabId) => void;
}

const CHECKLIST_ITEMS = [
  '所有文档均为独立文件，未压缩、未打包（严禁 ZIP）、未设置打开密码',
  '《基本信息表》已打印并交由学校审核加盖单位公章后扫描为 PDF',
  '《单元整体规划》与《课时教学设计》均已同时导出 .docx 和 .pdf 双格式',
  '所有插入文档的结构图/板书图均为 JPG 格式（≥300dpi）且不存在版权争议',
  '已登录实名申报官网 https://www.jsjyzy.com/cxal 准备上传（截止时间：2026年12月31日）',
];

export default function Step4ExportCenter({
  basicInfo,
  inspiration,
  unitPlan,
  lessonDesign,
  pptDeck,
  worksheet,
  expertReview,
  onOpenPrint,
  onBackToStep3,
  onJumpToStep3Tab,
}: Props) {
  const filenames = buildOfficialFilenames(basicInfo, inspiration);
  const missingItems: { label: string; tab: WorkspaceTabId }[] = [
    ...(!unitPlan ? [{ label: '单元整体规划', tab: 'tab2' as WorkspaceTabId }] : []),
    ...(!lessonDesign ? [{ label: '课时教学设计', tab: 'tab3' as WorkspaceTabId }] : []),
    ...(!pptDeck ? [{ label: '课时教学课件', tab: 'tab4' as WorkspaceTabId }] : []),
    ...(!worksheet ? [{ label: '学习任务单', tab: 'tab5' as WorkspaceTabId }] : []),
    ...(!expertReview ? [{ label: '专家100分预审', tab: 'tab6' as WorkspaceTabId }] : []),
  ];
  const [checked, setChecked] = useState<boolean[]>(() => CHECKLIST_ITEMS.map(() => false));
  const [submitting, setSubmitting] = useState(false);
  const [submitReceipt, setSubmitReceipt] = useState<{
    id: string;
    createdAt: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const exportAction = useExportAction();
  const { busyKey, error: exportError } = exportAction;
  // 保持原有 `runDownload(key, fn)` 调用约定，内部统一委托给 hook
  const runDownload = (key: string, fn: () => Promise<void>) => exportAction.run(fn, key);

  const toggleCheck = (idx: number) => {
    setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const handleSubmitRecord = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          basicInfo,
          inspiration,
          unitPlan,
          lessonDesign,
          pptDeck,
          worksheet,
          expertReview,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        createdAt?: string;
        error?: string;
      };
      if (!res.ok || !data.id) {
        throw new Error(data.error || '提交记录失败，请稍后重试。');
      }
      setSubmitReceipt({
        id: data.id,
        createdAt: data.createdAt || new Date().toISOString(),
      });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : '提交记录失败，请稍后重试。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">第 4 步 · 规范命名与独立导出</p>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            一键规范化导出中心
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            全部文件在浏览器本地实时生成并独立下载（不打包、不加密），文件名严格遵循官方征集规范。
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToStep3}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          返回第 3 步继续精修
        </button>
      </div>

      {exportError && (
        <ExportErrorBanner message={exportError} onClose={exportAction.clearError} />
      )}

      {!basicInfo.teacherName.trim() && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-center gap-3 text-sm text-amber-900">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            您尚未在第 1 步填写「教师姓名」，当前导出文件名将暂以“教师姓名”占位，建议补全后再正式导出提交。
          </span>
        </div>
      )}

      {missingItems.length > 0 && (
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-2.5 text-xs text-slate-800">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">
                当前仍有 {missingItems.length} 项材料处于「待生成」状态，对应导出按钮暂不可用
              </p>
              <p className="text-slate-600 mt-0.5">
                通常是分步生成过程中断或尚未触发对应模块生成，可点击下方按钮直接跳转至第 3 步单独生成或一键补全：
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pl-6">
            {missingItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onJumpToStep3Tab(item.tab)}
                className="px-3 py-1.5 rounded-lg border border-sky-300 bg-white text-sky-800 font-medium hover:bg-sky-50 cursor-pointer"
              >
                去生成《{item.label}》
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 cols: Independent File Export Cards */}
        <div className="lg:col-span-8 space-y-4">
          {/* 1. 基本信息表 */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">01. 申报基本信息材料</p>
              <h3 className="text-sm font-semibold text-slate-900 break-all mt-0.5">
                {filenames.basicInfoDocx}
              </h3>
              <p className="text-xs text-amber-700 mt-1">
                提示：导出或打印后请找学校审核意识形态及原创性、加盖单位公章后再扫描成 PDF。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={busyKey === 'basic'}
                onClick={() =>
                  runDownload('basic', () => exportBasicInfoDocx(basicInfo, inspiration))
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {busyKey === 'basic' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5 text-sky-600" />
                )}
                下载 Word
              </button>
              <button
                type="button"
                onClick={() => onOpenPrint('basicInfo')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                打印 / 导出 PDF
              </button>
            </div>
          </div>

          {/* 2. 单元整体规划 */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">02. 单元整体规划（模板 1）</p>
              <h3 className="text-sm font-semibold text-slate-900 break-all mt-0.5">
                {filenames.unitPlanDocx}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                A4 规范排版（页边距 2.54cm/3.18cm），已内嵌 300dpi 单元内容结构图。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!unitPlan || busyKey === 'unit'}
                onClick={() =>
                  unitPlan &&
                  runDownload('unit', () =>
                    exportUnitPlanDocx(basicInfo, inspiration, unitPlan)
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {busyKey === 'unit' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5 text-sky-600" />
                )}
                下载 Word
              </button>
              <button
                type="button"
                disabled={!unitPlan}
                onClick={() => onOpenPrint('unitPlan')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                A4 打印 / 导出 PDF
              </button>
            </div>
          </div>

          {/* 3. 课时教学设计 */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">03. 课时教学设计（模板 2）</p>
              <h3 className="text-sm font-semibold text-slate-900 break-all mt-0.5">
                {filenames.lessonDesignDocx}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                完整包含 12 项核心要素、3列表教学过程及设计意图、内嵌板书思维路径图。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!lessonDesign || busyKey === 'lesson'}
                onClick={() =>
                  lessonDesign &&
                  runDownload('lesson', () =>
                    exportLessonDesignDocx(basicInfo, inspiration, lessonDesign)
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {busyKey === 'lesson' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5 text-sky-600" />
                )}
                下载 Word
              </button>
              <button
                type="button"
                disabled={!lessonDesign}
                onClick={() => onOpenPrint('lessonDesign')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                A4 打印 / 导出 PDF
              </button>
            </div>
          </div>

          {/* 4. 教学课件 PPTX */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">04. 课时教学课件（模板 3）</p>
              <h3 className="text-sm font-semibold text-slate-900 break-all mt-0.5">
                {filenames.pptPptx}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                16:9 宽屏格式，兼容 Microsoft PowerPoint 与 WPS Office，含逐页演讲者备注。
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!pptDeck || busyKey === 'ppt'}
                onClick={() =>
                  pptDeck &&
                  runDownload('ppt', () => exportPptxDeck(basicInfo, inspiration, pptDeck))
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {busyKey === 'ppt' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Presentation className="w-3.5 h-3.5" />
                )}
                下载 PPTX 课件
              </button>
            </div>
          </div>

          {/* 5. 学习任务单（可选） */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                05. 学生课堂学习任务单（可选辅助材料）
              </p>
              <h3 className="text-sm font-semibold text-slate-900 break-all mt-0.5">
                {filenames.worksheetDocx}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                1-2 页学生课堂探究记录单与同伴互评量表，可直接打印发给学生。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!worksheet || busyKey === 'ws'}
                onClick={() =>
                  worksheet &&
                  runDownload('ws', () =>
                    exportWorksheetDocx(basicInfo, inspiration, worksheet)
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {busyKey === 'ws' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5 text-sky-600" />
                )}
                下载 Word
              </button>
              <button
                type="button"
                disabled={!worksheet}
                onClick={() => onOpenPrint('worksheet')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                A4 打印 / PDF
              </button>
            </div>
          </div>

          {/* 6. 高清图片下载区 */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                06. 高清图片独立下载区（≥300dpi 等效高分辨率 JPG）
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                已自动嵌入上方 Word 文档，也可单独下载原始高清 JPG 备用或二次排版插入。
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!unitPlan || busyKey === 'img1'}
                onClick={() =>
                  unitPlan &&
                  runDownload('img1', () =>
                    downloadUnitDiagramJpg(
                      unitPlan.structureDiagram,
                      filenames.unitDiagramJpg
                    )
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-900 text-xs font-medium hover:bg-sky-100 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImageDown className="w-4 h-4 text-sky-600" />
                {filenames.unitDiagramJpg}
              </button>
              <button
                type="button"
                disabled={!lessonDesign || busyKey === 'img2'}
                onClick={() =>
                  lessonDesign &&
                  runDownload('img2', () =>
                    downloadBlackboardDiagramJpg(
                      lessonDesign.section9Blackboard.diagram,
                      filenames.blackboardDiagramJpg
                    )
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-900 text-xs font-medium hover:bg-sky-100 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImageDown className="w-4 h-4 text-sky-600" />
                {filenames.blackboardDiagramJpg}
              </button>
            </div>
          </div>

          {/* 7. 提交本案例至评审记录库 */}
          <div className="bg-sky-50/60 border border-sky-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-sky-800">
                  07. 在线提交教学创新案例申报记录
                </p>
                <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                  保存完整案例材料与专家评估摘要至系统评审库
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  提交后将生成唯一受理编号，供教研评审人员统一查阅与初审处理。
                </p>
              </div>
              <button
                type="button"
                disabled={submitting || !basicInfo.teacherName.trim() || !inspiration.caseTitle.trim()}
                onClick={handleSubmitRecord}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {submitting ? '正在提交…' : submitReceipt ? '再次提交更新记录' : '提交案例申报记录'}
              </button>
            </div>

            {submitError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {submitReceipt && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    已成功提交申报记录，受理编号：
                    <strong className="font-mono-nums ml-1">{submitReceipt.id}</strong>
                  </span>
                </div>
                <span className="text-emerald-700 font-mono-nums">
                  {new Date(submitReceipt.createdAt).toLocaleString('zh-CN')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right 4 cols: Official Submission Checklist */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">提交前官方红线核对清单</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              上传前请逐项确认，避免因格式或命名问题导致初审被退回。
            </p>
          </div>

          <div className="space-y-2.5">
            {CHECKLIST_ITEMS.map((item, idx) => {
              const isDone = checked[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleCheck(idx)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors flex items-start gap-2.5 cursor-pointer ${
                    isDone
                      ? 'border-emerald-200 bg-emerald-50/40 text-emerald-950'
                      : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isDone ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <span className="text-xs leading-relaxed">{item}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-xs text-slate-600">
              官方实名申报与材料上传入口（截止日期：<span className="font-semibold text-slate-900 font-mono-nums">2026年12月31日</span>）：
            </p>
            <a
              href="https://www.jsjyzy.com/cxal"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 text-xs font-semibold hover:bg-sky-100 transition-colors"
            >
              前往教师专业发展与教学创新征集平台
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
