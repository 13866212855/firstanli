'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  RefreshCw,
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
import {
  LessonDesignPart1,
  LessonDesignPart2,
  LessonDesignPart3,
  LessonDesignPart4,
  isExpertReview,
  isLessonDesign,
  isPptDeck,
  isUnitPlan,
  isWorksheet,
  isReviewTargetTab,
  getReviewSignature,
} from '@/lib/ai-validate';
import { postJson } from '@/lib/client-ai';
import Step1BasicInfo from '@/components/Step1BasicInfo';
import Step2Inspiration from '@/components/Step2Inspiration';
import Step3Workspace, { WorkspaceTabId } from '@/components/Step3Workspace';
import Step4ExportCenter from '@/components/Step4ExportCenter';
import PrintPreviewModal, { PrintDocType } from '@/components/PrintPreviewModal';

const STORAGE_KEY = 'chuzhong_it_case_workbench_v1';
const UI_STORAGE_KEY = 'chuzhong_it_case_workbench_ui_v1';
const PERSIST_DEBOUNCE_MS = 400;
const RESET_ARM_TIMEOUT_MS = 5000;

type WizardStep = 1 | 2 | 3 | 4;

const TAB_IDS: readonly WorkspaceTabId[] = ['tab1', 'tab2', 'tab3', 'tab4', 'tab5', 'tab6'];

function isWizardStep(value: unknown): value is WizardStep {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

function isWorkspaceTab(value: unknown): value is WorkspaceTabId {
  return typeof value === 'string' && (TAB_IDS as readonly string[]).includes(value);
}

const INITIAL_STATE: CaseStudyState = {
  basicInfo: DEFAULT_BASIC_INFO,
  inspiration: DEFAULT_INSPIRATION,
  unitPlan: null,
  lessonDesign: null,
  pptDeck: null,
  worksheet: null,
  expertReview: null,
  reviewSignature: null,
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
  const [optimizingDimensionIndex, setOptimizingDimensionIndex] = useState<number | null>(null);
  const [optimizedSummaries, setOptimizedSummaries] = useState<Record<number, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [printDocType, setPrintDocType] = useState<PrintDocType | null>(null);
  const [resetArmed, setResetArmed] = useState(false);

  const persistTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const lessonDraftRef = useRef<{
    key: string;
    part1?: LessonDesignPart1;
    part2?: LessonDesignPart2;
    part3?: LessonDesignPart3;
  } | null>(null);
  // 供 pagehide 时同步 flush 使用，避免闭包拿到旧 state
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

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
            unitPlan: isUnitPlan(parsed.unitPlan) ? parsed.unitPlan : null,
            lessonDesign: isLessonDesign(parsed.lessonDesign) ? parsed.lessonDesign : null,
            pptDeck: isPptDeck(parsed.pptDeck) ? parsed.pptDeck : null,
            worksheet: isWorksheet(parsed.worksheet) ? parsed.worksheet : null,
            expertReview: isExpertReview(parsed.expertReview) ? parsed.expertReview : null,
            reviewSignature: typeof parsed.reviewSignature === 'string' ? parsed.reviewSignature : null,
          }));
        }
        const savedUi = localStorage.getItem(UI_STORAGE_KEY);
        if (savedUi) {
          const ui = JSON.parse(savedUi) as { step?: unknown; activeTab?: unknown };
          if (isWizardStep(ui.step)) setStep(ui.step);
          if (isWorkspaceTab(ui.activeTab)) setActiveTab(ui.activeTab);
        }
      } catch {
        // Ignore malformed storage
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist edits automatically (debounced: typing in a field no longer re-serializes the whole case every keystroke)
  useEffect(() => {
    if (!hydrated) return;
    if (persistTimerRef.current) window.clearTimeout(persistTimerRef.current);
    persistTimerRef.current = window.setTimeout(() => {
      persistTimerRef.current = null;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore quota errors
      }
    }, PERSIST_DEBOUNCE_MS);
  }, [state, hydrated]);

  // Flush any pending (debounced) write when the page is hidden/closed, so the last edits are never lost
  useEffect(() => {
    const flush = () => {
      if (persistTimerRef.current === null) return;
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateRef.current));
      } catch {
        // Ignore quota errors
      }
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  // Remember which step / tab the teacher was on so a refresh lands back where they left off
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(UI_STORAGE_KEY, JSON.stringify({ step, activeTab }));
    } catch {
      // Ignore quota errors
    }
  }, [step, activeTab, hydrated]);

  // Warn before accidentally closing the tab while an AI generation is in flight
  useEffect(() => {
    if (!loadingModule) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [loadingModule]);

  // Clear the "confirm reset" arm timer on unmount
  useEffect(
    () => () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    },
    []
  );

  // Expert review goes stale as soon as any reviewed material changes afterwards
  const currentReviewSignature = useMemo(
    () =>
      getReviewSignature(state.unitPlan, state.lessonDesign, state.pptDeck, state.worksheet),
    [state.unitPlan, state.lessonDesign, state.pptDeck, state.worksheet]
  );
  const isReviewStale =
    Boolean(state.expertReview) && state.reviewSignature !== currentReviewSignature;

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
      const json = await postJson<UnitPlanData>(
        '/api/ai/generate-unit-plan',
        { basicInfo: currentState.basicInfo, inspiration: currentState.inspiration },
        '生成单元整体规划'
      );
      setState((prev) => ({ ...prev, unitPlan: json }));
      return json;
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
    setErrorMsg(null);
    const activeUnitPlan = unitOverride !== undefined ? unitOverride : state.unitPlan;
    const draftKey = JSON.stringify({
      gradeBook: state.basicInfo.gradeBook,
      topic: state.basicInfo.topic,
      unitName: state.inspiration.unitName,
      lessonName: state.inspiration.lessonName,
      caseTitle: state.inspiration.caseTitle,
      coreIdea: state.inspiration.coreIdea,
      unitTitle: activeUnitPlan?.documentTitle ?? '',
    });
    if (!lessonDraftRef.current || lessonDraftRef.current.key !== draftKey) {
      lessonDraftRef.current = { key: draftKey };
    }

    try {
      let part1 = lessonDraftRef.current.part1;
      if (!part1) {
        setProgressText('步骤 2/4 · 第 1/4 阶段：正在生成课标依据、教材与学情分析...');
        part1 = await postJson<LessonDesignPart1>(
          '/api/ai/generate-lesson-design',
          {
            stage: 'part1',
            basicInfo: state.basicInfo,
            inspiration: state.inspiration,
            unitPlan: activeUnitPlan,
          },
          '生成课时教学设计（第 1 阶段）'
        );
        lessonDraftRef.current.part1 = part1;
      }

      let part2 = lessonDraftRef.current.part2;
      if (!part2) {
        setProgressText('步骤 2/4 · 第 2/4 阶段：正在生成核心素养目标、重难点与评价量表...');
        part2 = await postJson<LessonDesignPart2>(
          '/api/ai/generate-lesson-design',
          {
            stage: 'part2',
            basicInfo: state.basicInfo,
            inspiration: state.inspiration,
            unitPlan: activeUnitPlan,
            part1,
          },
          '生成课时教学设计（第 2 阶段）'
        );
        lessonDraftRef.current.part2 = part2;
      }

      let part3 = lessonDraftRef.current.part3;
      if (!part3) {
        setProgressText(
          '步骤 2/4 · 第 3/4 阶段：正在生成 45 分钟 5 环节教学过程（≥50% 动手实践）...'
        );
        part3 = await postJson<LessonDesignPart3>(
          '/api/ai/generate-lesson-design',
          {
            stage: 'part3',
            basicInfo: state.basicInfo,
            inspiration: state.inspiration,
            unitPlan: activeUnitPlan,
            part1,
            part2,
          },
          '生成课时教学设计（第 3 阶段）'
        );
        lessonDraftRef.current.part3 = part3;
      }

      setProgressText(
        '步骤 2/4 · 第 4/4 阶段：正在生成板书思维路径图、学习资源、反思与分层作业...'
      );
      const part4 = await postJson<LessonDesignPart4>(
        '/api/ai/generate-lesson-design',
        {
          stage: 'part4',
          basicInfo: state.basicInfo,
          inspiration: state.inspiration,
          unitPlan: activeUnitPlan,
          part2,
          part3,
        },
        '生成课时教学设计（第 4 阶段）'
      );

      const merged: LessonDesignData = { ...part1, ...part2, ...part3, ...part4 };
      lessonDraftRef.current = null;
      setState((prev) => ({ ...prev, lessonDesign: merged }));
      return merged;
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
      const json = await postJson<{ pptDeck: PptDeckData; worksheet: WorksheetData }>(
        '/api/ai/generate-ppt-worksheet',
        {
          basicInfo: state.basicInfo,
          inspiration: state.inspiration,
          lessonDesign: lessonOverride !== undefined ? lessonOverride : state.lessonDesign,
        },
        '生成课件与任务单'
      );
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
    overrides?: Partial<
      Pick<CaseStudyState, 'unitPlan' | 'lessonDesign' | 'pptDeck' | 'worksheet'>
    >
  ): Promise<ExpertReviewData | null> => {
    setLoadingModule('review');
    setProgressText('步骤 4/4：正在进行 5 条一票否决红线核查与 100 分专家预审...');
    setErrorMsg(null);
    const payload = {
      basicInfo: state.basicInfo,
      inspiration: state.inspiration,
      unitPlan: overrides?.unitPlan ?? state.unitPlan,
      lessonDesign: overrides?.lessonDesign ?? state.lessonDesign,
      pptDeck: overrides?.pptDeck ?? state.pptDeck,
      worksheet: overrides?.worksheet ?? state.worksheet,
    };
    try {
      const json = await postJson<ExpertReviewData>('/api/ai/expert-review', payload, '专家预审');
      const signature = getReviewSignature(
        payload.unitPlan,
        payload.lessonDesign,
        payload.pptDeck,
        payload.worksheet
      );
      setState((prev) => ({ ...prev, expertReview: json, reviewSignature: signature }));
      setOptimizedSummaries({});
      return json;
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '专家预审失败');
      return null;
    } finally {
      setLoadingModule(null);
      setProgressText(null);
    }
  };

  const optimizeDimensionByAdvice = async (
    dimIndex: number,
    dim: ExpertReviewData['dimensions'][number]
  ) => {
    setOptimizingDimensionIndex(dimIndex);
    setLoadingModule('review');
    setProgressText(`正在根据「${dim.name}」专家建议进行 AI 深度优化...`);
    setErrorMsg(null);
    try {
      const res = await postJson<{
        updatedTarget: 'unitPlan' | 'lessonDesign' | 'pptDeck' | 'worksheet';
        unitPlan?: UnitPlanData;
        lessonDesign?: LessonDesignData;
        pptDeck?: PptDeckData;
        worksheet?: WorksheetData;
        optimizationSummary: string;
      }>(
        '/api/ai/optimize-by-advice',
        {
          dimensionName: dim.name,
          score: dim.score,
          maxScore: dim.maxScore,
          strengths: dim.strengths,
          suggestions: dim.suggestions,
          targetTab: isReviewTargetTab(dim.targetTab) ? dim.targetTab : 'tab3',
          basicInfo: state.basicInfo,
          inspiration: state.inspiration,
          unitPlan: state.unitPlan,
          lessonDesign: state.lessonDesign,
          pptDeck: state.pptDeck,
          worksheet: state.worksheet,
        },
        `针对「${dim.name}」建议进行 AI 优化`
      );
      setState((prev) => ({
        ...prev,
        ...(res.unitPlan ? { unitPlan: res.unitPlan } : {}),
        ...(res.lessonDesign ? { lessonDesign: res.lessonDesign } : {}),
        ...(res.pptDeck ? { pptDeck: res.pptDeck } : {}),
        ...(res.worksheet ? { worksheet: res.worksheet } : {}),
      }));
      setOptimizedSummaries((prev) => ({
        ...prev,
        [dimIndex]: res.optimizationSummary,
      }));
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '针对专家建议优化失败');
    } finally {
      setOptimizingDimensionIndex(null);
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
      worksheet: pw.worksheet,
    });
  };

  // Continue generating only modules that are still missing (or stale review)
  const handleGenerateMissing = async () => {
    setStep(3);
    let unit = state.unitPlan;
    if (!unit) {
      setActiveTab('tab2');
      unit = await generateUnitPlan(state);
      if (!unit) return;
    }

    let lesson = state.lessonDesign;
    if (!lesson) {
      setActiveTab('tab3');
      lesson = await generateLessonDesign(unit);
      if (!lesson) return;
    }

    let ppt = state.pptDeck;
    let worksheet = state.worksheet;
    if (!ppt || !worksheet) {
      setActiveTab('tab4');
      const pw = await generatePptAndWorksheet(lesson);
      if (!pw) return;
      ppt = pw.pptDeck;
      worksheet = pw.worksheet;
    }

    if (!state.expertReview || isReviewStale) {
      setActiveTab('tab6');
      await runExpertReview({
        unitPlan: unit,
        lessonDesign: lesson,
        pptDeck: ppt,
        worksheet,
      });
    }
  };

  // Two-step confirm: the first click only "arms" the button, a second click within 5s actually resets.
  // This prevents one accidental click from wiping AI-generated materials that cost real quota.
  const disarmReset = () => {
    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    setResetArmed(false);
  };

  const handleResetClick = () => {
    if (loadingModule) return;
    if (!resetArmed) {
      setResetArmed(true);
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = null;
        setResetArmed(false);
      }, RESET_ARM_TIMEOUT_MS);
      return;
    }
    disarmReset();
    setState(INITIAL_STATE);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(UI_STORAGE_KEY);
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
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">材料生成状态</p>
                <span className="text-[11px] text-slate-400">点击跳转</span>
              </div>
              <div className="space-y-1 text-xs">
                {(
                  [
                    {
                      label: '基本信息表',
                      ready: Boolean(state.basicInfo.teacherName),
                      targetStep: 1 as WizardStep,
                      targetTab: null as WorkspaceTabId | null,
                    },
                    {
                      label: '单元整体规划',
                      ready: Boolean(state.unitPlan),
                      targetStep: 3 as WizardStep,
                      targetTab: 'tab2' as WorkspaceTabId,
                    },
                    {
                      label: '课时教学设计',
                      ready: Boolean(state.lessonDesign),
                      targetStep: 3 as WizardStep,
                      targetTab: 'tab3' as WorkspaceTabId,
                    },
                    {
                      label: '课时教学课件',
                      ready: Boolean(state.pptDeck),
                      targetStep: 3 as WizardStep,
                      targetTab: 'tab4' as WorkspaceTabId,
                    },
                    {
                      label: '学习任务单',
                      ready: Boolean(state.worksheet),
                      targetStep: 3 as WizardStep,
                      targetTab: 'tab5' as WorkspaceTabId,
                    },
                    {
                      label: '专家100分预审',
                      ready: Boolean(state.expertReview) && !isReviewStale,
                      targetStep: 3 as WizardStep,
                      targetTab: 'tab6' as WorkspaceTabId,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setStep(item.targetStep);
                      if (item.targetTab) setActiveTab(item.targetTab);
                    }}
                    className="w-full flex items-center justify-between text-slate-700 hover:bg-slate-50 rounded-md px-1.5 py-1 transition-colors cursor-pointer"
                  >
                    <span>{item.label}</span>
                    {item.label === '专家100分预审' && isReviewStale ? (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                        <RefreshCw className="w-3.5 h-3.5" />
                        需重新预审
                      </span>
                    ) : item.ready ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <Check className="w-3.5 h-3.5" />
                        已就绪
                      </span>
                    ) : (
                      <span className="text-sky-700 hover:underline">待生成</span>
                    )}
                  </button>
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
              onClick={handleResetClick}
              disabled={Boolean(loadingModule)}
              aria-pressed={resetArmed}
              className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                resetArmed
                  ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {resetArmed ? '再次点击确认清空（5 秒内有效）' : '重置为初始默认模板'}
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
                  isReviewStale={isReviewStale}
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
                  onOptimizeDimension={optimizeDimensionByAdvice}
                  optimizingDimensionIndex={optimizingDimensionIndex}
                  optimizedSummaries={optimizedSummaries}
                  onGenerateMissing={handleGenerateMissing}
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
                  expertReview={state.expertReview}
                  onOpenPrint={(type) => setPrintDocType(type)}
                  onBackToStep3={() => setStep(3)}
                  onJumpToStep3Tab={(tab) => {
                    setStep(3);
                    setActiveTab(tab);
                  }}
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
