import {
  GRADE_OPTIONS,
  TOPIC_OPTIONS,
  ExpertReviewData,
  LessonDesignData,
  PptDeckData,
  PptSlide,
  TeacherBasicInfo,
  TeachingInspiration,
  TeachingProcessRow,
  UnitPlanData,
  WorksheetData,
} from '@/types/case-study';

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isStr = (v: unknown) => typeof v === 'string';
const isArr = Array.isArray;

export function isBasicInfo(data: unknown): data is TeacherBasicInfo {
  if (!isPlainObject(data)) return false;
  return (
    isStr(data.teacherName) &&
    isStr(data.schoolName) &&
    isStr(data.textbookVersion) &&
    (GRADE_OPTIONS as readonly string[]).includes(data.gradeBook as string) &&
    (TOPIC_OPTIONS.map((t) => t.id) as readonly string[]).includes(data.topic as string)
  );
}

export function isInspiration(data: unknown): data is TeachingInspiration {
  return (
    isPlainObject(data) &&
    isStr(data.unitName) &&
    isStr(data.lessonName) &&
    isStr(data.caseTitle) &&
    isStr(data.hardwareEnv) &&
    isStr(data.coreIdea) &&
    isStr(data.studentObservation)
  );
}

/** 路由请求体的最小结构校验：所有生成类接口都要求 basicInfo + inspiration 合法。 */
export function hasBasicInfoAndInspiration(data: unknown): boolean {
  return (
    isPlainObject(data) && isBasicInfo(data.basicInfo) && isInspiration(data.inspiration)
  );
}

/**
 * 对参与专家预审的三份材料做稳定哈希（FNV-1a 32 位 ×2）。
 * 用于判断预审报告生成后材料是否又被修改。
 */
export function getReviewSignature(
  unitPlan: UnitPlanData | null,
  lessonDesign: LessonDesignData | null,
  pptDeck: PptDeckData | null,
  worksheet: WorksheetData | null = null
): string {
  const source = JSON.stringify({ u: unitPlan, l: lessonDesign, p: pptDeck, w: worksheet });
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < source.length; i++) {
    const c = source.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = (h2 + c + Math.imul(h2 ^ c, 0x5bd1e995)) >>> 0;
  }
  return `${source.length.toString(36)}-${h1.toString(36)}-${h2.toString(36)}`;
}

/** 校正教学环节时长：保证整数且总和=45分钟，动手实践总计>=24分钟 */
export function normalizeTeachingProcessRows(rawRows: TeachingProcessRow[]): TeachingProcessRow[] {
  const rows = rawRows.map((r) => ({
    ...r,
    durationMinutes: Math.max(2, Math.round(r.durationMinutes || 5)),
  }));
  const sum = () => rows.reduce((s, r) => s + r.durationMinutes, 0);
  const handsOn = rows.filter((r) => r.isHandsOn).reduce((s, r) => s + r.durationMinutes, 0);
  if (handsOn < 24 && rows.some((r) => r.isHandsOn)) {
    const firstHands = rows.find((r) => r.isHandsOn)!;
    firstHands.durationMinutes += 24 - handsOn;
  }
  let diff = 45 - sum();
  while (diff !== 0) {
    const candidates =
      diff > 0
        ? rows.filter((r) => r.isHandsOn)
        : rows.filter((r) => !r.isHandsOn && r.durationMinutes > 3);
    const pool = candidates.length > 0 ? candidates : rows.filter((r) => r.durationMinutes > 3);
    if (pool.length === 0) break;
    const target = pool[0];
    if (diff > 0) {
      target.durationMinutes += 1;
      diff -= 1;
    } else {
      target.durationMinutes -= 1;
      diff += 1;
    }
  }
  return rows;
}

export function isUnitPlan(data: unknown): data is UnitPlanData {
  if (!isPlainObject(data)) return false;
  const diagram = data.structureDiagram;
  return (
    isStr(data.documentTitle) &&
    isStr(data.curriculumAlignment) &&
    isArr(data.textbookAnalysisTable) &&
    data.textbookAnalysisTable.every(isPlainObject) &&
    isStr(data.structureSummary) &&
    isPlainObject(diagram) &&
    isArr(diagram.branches) &&
    diagram.branches.every((b) => isPlainObject(b) && isArr(b.keyPoints)) &&
    isArr(data.goalMappingTable) &&
    data.goalMappingTable.every(isPlainObject) &&
    isArr(data.innovations) &&
    data.innovations.every(isPlainObject)
  );
}

export type LessonDesignPart1 = Pick<
  LessonDesignData,
  | 'documentTitle'
  | 'totalDurationMinutes'
  | 'chapterInfo'
  | 'section1Curriculum'
  | 'section2TextbookAnalysis'
  | 'section3StudentAnalysis'
>;

export type LessonDesignPart2 = Pick<
  LessonDesignData,
  | 'section4Objectives'
  | 'section5KeyDifficulties'
  | 'section6Innovations'
  | 'section8Evaluation'
>;

export type LessonDesignPart3 = Pick<LessonDesignData, 'section7TeachingProcess'>;

export type LessonDesignPart4 = Pick<
  LessonDesignData,
  | 'section9Blackboard'
  | 'section10Resources'
  | 'section11Reflection'
  | 'section12Homework'
>;

export function isLessonDesignPart1(data: unknown): data is LessonDesignPart1 {
  if (!isPlainObject(data)) return false;
  return (
    isStr(data.documentTitle) &&
    typeof data.totalDurationMinutes === 'number' &&
    isStr(data.chapterInfo) &&
    isStr(data.section1Curriculum) &&
    isPlainObject(data.section2TextbookAnalysis) &&
    isPlainObject(data.section3StudentAnalysis)
  );
}

export function isLessonDesignPart2(data: unknown): data is LessonDesignPart2 {
  if (!isPlainObject(data)) return false;
  const evaluation = data.section8Evaluation;
  return (
    isPlainObject(data.section4Objectives) &&
    isPlainObject(data.section5KeyDifficulties) &&
    isArr(data.section6Innovations) &&
    data.section6Innovations.every(isStr) &&
    isPlainObject(evaluation) &&
    isArr(evaluation.rubricTable) &&
    evaluation.rubricTable.every(isPlainObject)
  );
}

export function isLessonDesignPart3(data: unknown): data is LessonDesignPart3 {
  if (!isPlainObject(data)) return false;
  const process = data.section7TeachingProcess;
  return (
    isPlainObject(process) &&
    isArr(process.rows) &&
    process.rows.length >= 4 &&
    process.rows.every(
      (r) =>
        isPlainObject(r) &&
        isStr(r.phaseName) &&
        typeof r.durationMinutes === 'number' &&
        typeof r.isHandsOn === 'boolean'
    ) &&
    isStr(process.designIntent)
  );
}

export function isLessonDesignPart4(data: unknown): data is LessonDesignPart4 {
  if (!isPlainObject(data)) return false;
  const blackboard = data.section9Blackboard;
  const resources = data.section10Resources;
  const homework = data.section12Homework;
  return (
    isPlainObject(blackboard) &&
    isPlainObject(blackboard.diagram) &&
    isArr(blackboard.diagram.columns) &&
    blackboard.diagram.columns.every((c) => isPlainObject(c) && isArr(c.nodes)) &&
    isPlainObject(resources) &&
    isArr(resources.physicalEnvironment) &&
    isArr(resources.virtualEnvironment) &&
    isPlainObject(data.section11Reflection) &&
    isPlainObject(homework) &&
    isArr(homework.mandatoryTasks) &&
    isArr(homework.optionalTasks)
  );
}

export function isLessonDesign(data: unknown): data is LessonDesignData {
  return (
    isLessonDesignPart1(data) &&
    isLessonDesignPart2(data) &&
    isLessonDesignPart3(data) &&
    isLessonDesignPart4(data)
  );
}

export function isPptDeck(data: unknown): data is PptDeckData {
  return (
    isPlainObject(data) &&
    isStr(data.deckTitle) &&
    isArr(data.slides) &&
    data.slides.length > 0 &&
    data.slides.every(
      (s) =>
        isPlainObject(s) &&
        isStr(s.title) &&
        isArr(s.bulletPoints) &&
        s.bulletPoints.every(isStr)
    )
  );
}

export function normalizePptSlide(slide: PptSlide): PptSlide {
  return {
    ...slide,
    slideNumber: typeof slide.slideNumber === 'number' ? slide.slideNumber : 0,
    layoutType: slide.layoutType || '概念图解页',
    subtitle: slide.subtitle ?? '',
    visualHint: slide.visualHint ?? '',
    imagePlaceholderDesc: slide.imagePlaceholderDesc ?? '',
    speakerNotes: slide.speakerNotes ?? '',
  };
}

export function isWorksheet(data: unknown): data is WorksheetData {
  if (!isPlainObject(data)) return false;
  return (
    isStr(data.title) &&
    isStr(data.scenarioContext) &&
    isStr(data.studentInfoLine) &&
    isArr(data.tasks) &&
    data.tasks.length > 0 &&
    data.tasks.every(
      (t) =>
        isPlainObject(t) &&
        isStr(t.taskTitle) &&
        isStr(t.guidance) &&
        isStr(t.recordPrompt) &&
        isArr(t.tableColumns) &&
        t.tableColumns.length > 0
    ) &&
    isArr(data.selfAndPeerEval) &&
    data.selfAndPeerEval.every(isPlainObject) &&
    isStr(data.reflectionQuestion)
  );
}

export const REVIEW_TARGET_TABS = ['tab2', 'tab3', 'tab4', 'tab5'] as const;
export type ReviewTargetTab = (typeof REVIEW_TARGET_TABS)[number];

export function isReviewTargetTab(value: unknown): value is ReviewTargetTab {
  return typeof value === 'string' && (REVIEW_TARGET_TABS as readonly string[]).includes(value);
}

export function isExpertReview(data: unknown): data is ExpertReviewData {
  return (
    isPlainObject(data) &&
    typeof data.totalScore === 'number' &&
    isArr(data.redLineChecks) &&
    data.redLineChecks.every(isPlainObject) &&
    isArr(data.dimensions) &&
    data.dimensions.every(isPlainObject) &&
    isStr(data.handsOnMinutesSummary) &&
    isStr(data.overallVerdict) &&
    isArr(data.priorityActions)
  );
}

export function normalizeExpertReview(data: ExpertReviewData): ExpertReviewData {
  return {
    ...data,
    dimensions: data.dimensions.map((d) => ({
      ...d,
      maxScore: typeof d.maxScore === 'number' ? d.maxScore : 0,
      score: typeof d.score === 'number' ? d.score : 0,
      strengths: d.strengths ?? '',
      suggestions: d.suggestions ?? '',
      targetTab: isReviewTargetTab(d.targetTab) ? d.targetTab : 'tab3',
    })),
    priorityActions: data.priorityActions.filter(isStr),
  };
}
