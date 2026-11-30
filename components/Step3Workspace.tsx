'use client';

import React from 'react';
import {
  FileText,
  Layers,
  BookOpenCheck,
  Presentation,
  ClipboardList,
  Award,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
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
import Tab1BasicInfoTable from '@/components/tabs/Tab1BasicInfoTable';
import Tab2UnitPlan from '@/components/tabs/Tab2UnitPlan';
import Tab3LessonDesign from '@/components/tabs/Tab3LessonDesign';
import Tab4PptBuilder from '@/components/tabs/Tab4PptBuilder';
import Tab5Worksheet from '@/components/tabs/Tab5Worksheet';
import Tab6ExpertReview from '@/components/tabs/Tab6ExpertReview';
import { PrintDocType } from '@/components/PrintPreviewModal';

export type WorkspaceTabId = 'tab1' | 'tab2' | 'tab3' | 'tab4' | 'tab5' | 'tab6';

interface Props {
  activeTab: WorkspaceTabId;
  onTabChange: (tab: WorkspaceTabId) => void;
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  unitPlan: UnitPlanData | null;
  lessonDesign: LessonDesignData | null;
  pptDeck: PptDeckData | null;
  worksheet: WorksheetData | null;
  expertReview: ExpertReviewData | null;
  /** 预审报告生成后材料又被修改 => true，提示重新预审 */
  isReviewStale: boolean;
  onChangeUnitPlan: (d: UnitPlanData) => void;
  onChangeLessonDesign: (d: LessonDesignData) => void;
  onChangePptDeck: (d: PptDeckData) => void;
  onChangeWorksheet: (d: WorksheetData) => void;
  onGenerateUnitPlan: () => void;
  onGenerateLessonDesign: () => void;
  onGeneratePptAndWorksheet: () => void;
  onRunExpertReview: () => void;
  onOptimizeDimension: (
    dimIndex: number,
    dim: ExpertReviewData['dimensions'][number]
  ) => void;
  optimizingDimensionIndex: number | null;
  optimizedSummaries: Record<number, string>;
  onGenerateMissing: () => void;
  loadingModule: 'unit' | 'lesson' | 'ppt' | 'review' | null;
  generationProgressText: string | null;
  onOpenPrint: (type: PrintDocType) => void;
  onBackToStep2: () => void;
  onGoToExportCenter: () => void;
}

export default function Step3Workspace({
  activeTab,
  onTabChange,
  basicInfo,
  inspiration,
  unitPlan,
  lessonDesign,
  pptDeck,
  worksheet,
  expertReview,
  isReviewStale,
  onChangeUnitPlan,
  onChangeLessonDesign,
  onChangePptDeck,
  onChangeWorksheet,
  onGenerateUnitPlan,
  onGenerateLessonDesign,
  onGeneratePptAndWorksheet,
  onRunExpertReview,
  onOptimizeDimension,
  optimizingDimensionIndex,
  optimizedSummaries,
  onGenerateMissing,
  loadingModule,
  generationProgressText,
  onOpenPrint,
  onBackToStep2,
  onGoToExportCenter,
}: Props) {
  const hasMissingModules =
    !unitPlan || !lessonDesign || !pptDeck || !worksheet || !expertReview || isReviewStale;

  const tabs: {
    id: WorkspaceTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    ready: boolean;
  }[] = [
    { id: 'tab1', label: '1. 基本信息表', icon: FileText, ready: Boolean(basicInfo.teacherName) },
    { id: 'tab2', label: '2. 单元整体规划', icon: Layers, ready: Boolean(unitPlan) },
    { id: 'tab3', label: '3. 课时教学设计', icon: BookOpenCheck, ready: Boolean(lessonDesign) },
    { id: 'tab4', label: '4. 课时教学课件', icon: Presentation, ready: Boolean(pptDeck) },
    { id: 'tab5', label: '5. 学习任务单', icon: ClipboardList, ready: Boolean(worksheet) },
    { id: 'tab6', label: '6. AI 专家预审', icon: Award, ready: Boolean(expertReview) && !isReviewStale },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">第 3 步 · 在线精修与质量核验</p>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            AI 深度生成与分段精修工作区
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToStep2}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            返回修改构想
          </button>
          {hasMissingModules && (
            <button
              type="button"
              onClick={onGenerateMissing}
              disabled={Boolean(loadingModule)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 text-xs font-medium hover:bg-sky-100 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loadingModule ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              一键补全待生成模块
            </button>
          )}
          <button
            type="button"
            onClick={onGoToExportCenter}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            前往第 4 步：导出中心
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Async Progress Banner */}
      {loadingModule && generationProgressText && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-sky-600 animate-spin shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-sky-950">{generationProgressText}</p>
            <p className="text-xs text-sky-700 mt-0.5">
              采用分模块异步生成策略，确保单元规划、12项课时设计、PPT与专家评估内容详实不截断。
            </p>
          </div>
        </div>
      )}

      {/* Segmented 6-Tab Navigation */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-sky-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              {tab.ready && (
                <Check className="w-3 h-3 text-emerald-600 shrink-0" aria-label="已就绪" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'tab1' && (
          <Tab1BasicInfoTable
            basicInfo={basicInfo}
            inspiration={inspiration}
            onOpenPrint={() => onOpenPrint('basicInfo')}
          />
        )}

        {activeTab === 'tab2' && (
          <Tab2UnitPlan
            basicInfo={basicInfo}
            inspiration={inspiration}
            data={unitPlan}
            onChange={onChangeUnitPlan}
            onRegenerate={onGenerateUnitPlan}
            isGenerating={loadingModule === 'unit'}
            onOpenPrint={() => onOpenPrint('unitPlan')}
          />
        )}

        {activeTab === 'tab3' && (
          <Tab3LessonDesign
            basicInfo={basicInfo}
            inspiration={inspiration}
            data={lessonDesign}
            onChange={onChangeLessonDesign}
            onRegenerate={onGenerateLessonDesign}
            isGenerating={loadingModule === 'lesson'}
            onOpenPrint={() => onOpenPrint('lessonDesign')}
          />
        )}

        {activeTab === 'tab4' && (
          <Tab4PptBuilder
            basicInfo={basicInfo}
            inspiration={inspiration}
            data={pptDeck}
            onChange={onChangePptDeck}
            onRegenerate={onGeneratePptAndWorksheet}
            isGenerating={loadingModule === 'ppt'}
          />
        )}

        {activeTab === 'tab5' && (
          <Tab5Worksheet
            basicInfo={basicInfo}
            inspiration={inspiration}
            data={worksheet}
            onChange={onChangeWorksheet}
            onRegenerate={onGeneratePptAndWorksheet}
            isGenerating={loadingModule === 'ppt'}
            onOpenPrint={() => onOpenPrint('worksheet')}
          />
        )}

        {activeTab === 'tab6' && (
          <Tab6ExpertReview
            basicInfo={basicInfo}
            inspiration={inspiration}
            unitPlan={unitPlan}
            lessonDesign={lessonDesign}
            pptDeck={pptDeck}
            worksheet={worksheet}
            data={expertReview}
            isStale={isReviewStale}
            onRunReview={onRunExpertReview}
            isReviewing={loadingModule === 'review' && optimizingDimensionIndex === null}
            isBusy={Boolean(loadingModule)}
            optimizingIndex={optimizingDimensionIndex}
            optimizedSummaries={optimizedSummaries}
            onOptimizeDimension={onOptimizeDimension}
            onJumpToTab={(t) => onTabChange(t)}
          />
        )}
      </div>
    </div>
  );
}
