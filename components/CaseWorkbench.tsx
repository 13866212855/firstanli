'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  UserCheck,
  Lightbulb,
  SlidersHorizontal,
  Download,
  RotateCcw,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  CaseStudyState,
  DEFAULT_BASIC_INFO,
  DEFAULT_INSPIRATION,
  PresetCaseTemplate,
  UnitPlanData,
  LessonDesignData,
  PptDeckData,
  WorksheetData,
  ExpertReviewData,
} from '@/types/case-study';
import Step1BasicInfo from '@/components/Step1BasicInfo';
import Step2Inspiration from '@/components/Step2Inspiration';
import Step3Workspace, { WorkspaceTabId } from '@/components/Step3Workspace';
import Step4ExportCenter from '@/components/Step4ExportCenter';
import PrintPreviewModal, { PrintDocType } from '@/components/PrintPreviewModal';

const STORAGE_KEY = 'chuzhong_it_case_workbench_v1';

type WizardStep = 1 | 2 | 3 | 4;

const INITIAL_STATE: CaseStudyState = {
  basicInfo: DEFAULT_BASIC_INFO,
  inspiration: DEFAULT_INSPIRATION,
  unitPlan: null,
  lessonDesign: null,
  pptDeck: null,
  worksheet: null,
  expertReview: null,
};

export default function CaseWorkbench() {
  const [state, setState] = useState<CaseStudyState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [step, setStep] = useState<WizardStep>(1);
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('tab1');
  const [loadingModule, setLoadingModule] = useState<
    'unit' | 'lesson' | 'ppt' | 'review' | null
  >(null);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [printDocType, setPrintDocType] = useState<PrintDocType | null>(null);

  // Restore saved state safely on client mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<CaseStudyState>;
          setState((prev) => ({
            ...prev,
            basicInfo: { ...DEFAULT_BASIC_INFO, ...(parsed.basicInfo || {}) },
            inspiration: { ...DEFAULT_INSPIRATION, ...(parsed.inspiration || {}) },
            unitPlan: parsed.unitPlan ?? null,
            lessonDesign: parsed.lessonDesign ?? null,
            pptDeck: parsed.pptDeck ?? null,
            worksheet: parsed.worksheet ?? null,
            expertReview: parsed.expertReview ?? null,
          }));
        }
      } catch {
        // Ignore malformed storage
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist edits automatically
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, hydrated]);

  const handleApplyPreset = (preset: PresetCaseTemplate) => {
    setState((prev) => ({
      ...prev,
      basicInfo: {
        ...prev.basicInfo,
        topic: preset.topic,
        gradeBook: preset.gradeBook,
        textbookVersion: preset.textbookVersion,
      },
      inspiration: preset.inspiration,
    }));
  };

  const generateUnitPlan = async (currentState = state): Promise<UnitPlanData | null> => {
    setLoadingModule('unit');
    setProgressText('步骤 1/4：正在依据2022版课标生成《单元整体规划》与结构图...');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/generate-unit-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          basicInfo: currentState.basicInfo,
          inspiration: currentState.inspiration,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '生成单元整体规划失败');
      setState((prev) => ({ ...prev, unitPlan: json }));
      return json as UnitPlanData;
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '生成单元整体规划失败');
      return null;
    } finally {
      setLoadingModule(null);
      setProgressText(null);
    }
  };

  const generateLessonDesign = async (
    unitOverride?: UnitPlanData | null
  ): Promise<LessonDesignData | null> => {
    setLoadingModule('lesson');
    setProgressText('步骤 2/4：正在生成《课时教学设计》（12项核心要素 · 动手实践≥50%）...');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/generate-lesson-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          basicInfo: state.basicInfo,
          inspiration: state.inspiration,
          unitPlan: unitOverride !== undefined ? unitOverride : state.unitPlan,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '生成课时教学设计失败');
      setState((prev) => ({ ...prev, lessonDesign: json }));
      return json as LessonDesignData;
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '生成课时教学设计失败');
      return null;
    } finally {
      setLoadingModule(null);
      setProgressText(null);
    }
  };

  const generatePptAndWorksheet = async (
    lessonOverride?: LessonDesignData | null
  ): Promise<{ pptDeck: PptDeckData; worksheet: WorksheetData } | null> => {
    setLoadingModule('ppt');
    setProgressText('步骤 3/4：正在同步生成《课时教学课件》(12页) 与《学习任务单》...');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/generate-ppt-worksheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          basicInfo: state.basicInfo,
          inspiration: state.inspiration,
          lessonDesign:
            lessonOverride !== undefined ? lessonOverride : state.lessonDesign,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '生成课件与任务单失败');
      setState((prev) => ({
        ...prev,
        pptDeck: json.pptDeck,
        worksheet: json.worksheet,
      }));
      return json;
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '生成课件与任务单失败');
      return null;
    } finally {
      setLoadingModule(null);
      setProgressText(null);
    }
  };

  const runExpertReview = async (
    overrides?: Partial<Pick<CaseStudyState, 'unitPlan' | 'lessonDesign' | 'pptDeck'>>
  ): Promise<ExpertReviewData | null> => {
    setLoadingModule('review');
    setProgressText('步骤 4/4：正在进行 5 条一票否决红线核查与 100 分专家预审...');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/expert-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          basicInfo: state.basicInfo,
          inspiration: state.inspiration,
          unitPlan: overrides?.unitPlan ?? state.unitPlan,
          lessonDesign: overrides?.lessonDesign ?? state.lessonDesign,
          pptDeck: overrides?.pptDeck ?? state.pptDeck,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || '专家预审失败');
      setState((prev) => ({ ...prev, expertReview: json }));
      return json as ExpertReviewData;
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '专家预审失败');
      return null;
    } finally {
      setLoadingModule(null);
      setProgressText(null);
    }
  };

  // Full modular async pipeline
  const handleGenerateAll = async () => {
    setStep(3);
    setActiveTab('tab2');
    const unit = await generateUnitPlan(state);
    if (!unit) return;

    setActiveTab('tab3');
    const lesson = await generateLessonDesign(unit);
    if (!lesson) return;

    setActiveTab('tab4');
    const pw = await generatePptAndWorksheet(lesson);
    if (!pw) return;

    setActiveTab('tab6');
    await runExpertReview({
      unitPlan: unit,
      lessonDesign: lesson,
      pptDeck: pw.pptDeck,
    });
  };

  const handleReset = () => {
    setState(INITIAL_STATE);
    localStorage.removeItem(STORAGE_KEY);
    setStep(1);
    setActiveTab('tab1');
    setErrorMsg(null);
  };

  const navSteps: {
    id: WizardStep;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 1, title: '基础信息配置', subtitle: '教师单位与专题选择', icon: UserCheck },
    { id: 2, title: '教学灵感与学情', subtitle: '低门槛构想与AI扩写', icon: Lightbulb },
    { id: 3, title: '在线生成与精修', subtitle: '6大模块编辑与预审', icon: SlidersHorizontal },
    { id: 4, title: '规范导出中心', subtitle: 'Word/PDF/PPTX/JPG', icon: Download },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Bar (3-zone contract, hidden during native PDF print) */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setStep(1);
          }}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          初中信息科技教学创新案例系统
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navSteps.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                step === s.id
                  ? 'border-sky-600 text-sky-900 font-semibold'
                  : 'border-transparent'
              }`}
            >
              {s.id}. {s.title}
            </button>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setStep(4)}
            className="px-4 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            规范导出中心
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="no-print flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row">
        {/* Left Sidebar */}
        <aside className="lg:w-[270px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-3">四步工作流程导航</p>
              <div className="space-y-2">
                {navSteps.map((s) => {
                  const Icon = s.icon;
                  const active = step === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStep(s.id)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors flex items-center gap-3 cursor-pointer ${
                        active
                          ? 'border-sky-600 bg-sky-50/70 text-sky-950'
                          : 'border-transparent hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          active ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">
                          第 {s.id} 步 · {s.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{s.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Materials Status Summary */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <p className="text-xs font-semibold text-slate-500">材料生成状态</p>
              <div className="space-y-2 text-xs">
                {[
                  { label: '基本信息表', ready: Boolean(state.basicInfo.teacherName) },
                  { label: '单元整体规划', ready: Boolean(state.unitPlan) },
                  { label: '课时教学设计', ready: Boolean(state.lessonDesign) },
                  { label: '课时教学课件', ready: Boolean(state.pptDeck) },
                  { label: '学习任务单', ready: Boolean(state.worksheet) },
                  { label: '专家100分预审', ready: Boolean(state.expertReview) },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between text-slate-700"
                  >
                    <span>{item.label}</span>
                    {item.ready ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <Check className="w-3.5 h-3.5" />
                        已就绪
                      </span>
                    ) : (
                      <span className="text-slate-400">待生成</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar Footer Actions */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            {loadingModule && (
              <div className="flex items-center gap-2 text-xs text-sky-700 font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span className="truncate">AI 正在分步生成中...</span>
              </div>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 text-xs font-medium hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置为初始默认模板
            </button>
          </div>
        </aside>

        {/* Right Main Content Viewport */}
        <main className="flex-1 p-6 sm:p-8 lg:p-10 min-w-0">
          {errorMsg && (
            <div className="mb-6 rounded-xl border border-rose-300 bg-rose-50 p-4 flex items-start gap-3 text-sm text-rose-900">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">操作遇到问题</p>
                <p className="text-xs text-rose-800 mt-0.5">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-xs text-rose-700 underline cursor-pointer shrink-0"
              >
                关闭
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {step === 1 && (
                <Step1BasicInfo
                  data={state.basicInfo}
                  onChange={(basicInfo) => setState((prev) => ({ ...prev, basicInfo }))}
                  onNext={() => setStep(2)}
                />
              )}

              {step === 2 && (
                <Step2Inspiration
                  basicInfo={state.basicInfo}
                  data={state.inspiration}
                  onChange={(inspiration) => setState((prev) => ({ ...prev, inspiration }))}
                  onApplyPreset={handleApplyPreset}
                  onBack={() => setStep(1)}
                  onGenerateAll={handleGenerateAll}
                  isGenerating={Boolean(loadingModule)}
                />
              )}

              {step === 3 && (
                <Step3Workspace
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  basicInfo={state.basicInfo}
                  inspiration={state.inspiration}
                  unitPlan={state.unitPlan}
                  lessonDesign={state.lessonDesign}
                  pptDeck={state.pptDeck}
                  worksheet={state.worksheet}
                  expertReview={state.expertReview}
                  onChangeUnitPlan={(unitPlan) => setState((prev) => ({ ...prev, unitPlan }))}
                  onChangeLessonDesign={(lessonDesign) =>
                    setState((prev) => ({ ...prev, lessonDesign }))
                  }
                  onChangePptDeck={(pptDeck) => setState((prev) => ({ ...prev, pptDeck }))}
                  onChangeWorksheet={(worksheet) => setState((prev) => ({ ...prev, worksheet }))}
                  onGenerateUnitPlan={() => generateUnitPlan()}
                  onGenerateLessonDesign={() => generateLessonDesign()}
                  onGeneratePptAndWorksheet={() => generatePptAndWorksheet()}
                  onRunExpertReview={() => runExpertReview()}
                  loadingModule={loadingModule}
                  generationProgressText={progressText}
                  onOpenPrint={(type) => setPrintDocType(type)}
                  onBackToStep2={() => setStep(2)}
                  onGoToExportCenter={() => setStep(4)}
                />
              )}

              {step === 4 && (
                <Step4ExportCenter
                  basicInfo={state.basicInfo}
                  inspiration={state.inspiration}
                  unitPlan={state.unitPlan}
                  lessonDesign={state.lessonDesign}
                  pptDeck={state.pptDeck}
                  worksheet={state.worksheet}
                  onOpenPrint={(type) => setPrintDocType(type)}
                  onBackToStep3={() => setStep(3)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Native A4 Print / PDF Export Modal */}
      <PrintPreviewModal
        docType={printDocType}
        onClose={() => setPrintDocType(null)}
        basicInfo={state.basicInfo}
        inspiration={state.inspiration}
        unitPlan={state.unitPlan}
        lessonDesign={state.lessonDesign}
        worksheet={state.worksheet}
      />
    </div>
  );
}
