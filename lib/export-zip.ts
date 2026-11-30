import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import {
  ExpertReviewData,
  LessonDesignData,
  PptDeckData,
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  WorksheetData,
  buildOfficialFilenames,
  extractGradeShort,
} from '@/types/case-study';
import {
  buildBasicInfoDocxBlob,
  buildLessonDesignDocxBlob,
  buildUnitPlanDocxBlob,
  buildWorksheetDocxBlob,
} from '@/lib/export-docx';
import { buildPptxDeckBlob } from '@/lib/export-pptx';
import {
  renderBlackboardDiagramJpgBytes,
  renderUnitDiagramJpgBytes,
} from '@/lib/diagram-export';

export interface BundleMaterialsInput {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  unitPlan: UnitPlanData | null;
  lessonDesign: LessonDesignData | null;
  pptDeck: PptDeckData | null;
  worksheet: WorksheetData | null;
  expertReview: ExpertReviewData | null;
}

function formatExpertReviewText(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  review: ExpertReviewData
): string {
  const lines: string[] = [
    '============================================================',
    'AI 专家预审与 100 分自检报告',
    '============================================================',
    `案例名称：${inspiration.caseTitle}`,
    `申报教师：${basicInfo.teacherName || '未填写'}（${basicInfo.schoolName}）`,
    `学科专题：${basicInfo.textbookVersion} ${basicInfo.gradeBook} · ${basicInfo.topic}`,
    `综合预估得分：${review.totalScore} / 100 分`,
    `实践时长核查：${review.handsOnMinutesSummary}（${review.handsOnRatioVerified ? '达标' : '未达标'}）`,
    '',
    '【主审专家综合评语】',
    review.overallVerdict,
    '',
    '【优先修改建议】',
    ...review.priorityActions.map((act, i) => `${i + 1}. ${act}`),
    '',
    '【一、初审 5 条“一票否决”红线核查】',
    ...review.redLineChecks.map(
      (c, i) => `${i + 1}. ${c.name} [${c.passed ? '通过' : '风险项'}]：${c.finding}`
    ),
    '',
    '【二、复审 100 分分项评分与修改建议】',
    ...review.dimensions.flatMap((d, i) => [
      `${i + 1}. ${d.name}：${d.score} / ${d.maxScore} 分`,
      `   - 亮点肯定：${d.strengths}`,
      `   - 打磨建议：${d.suggestions}`,
    ]),
  ];
  return lines.join('\n');
}

export async function exportAllMaterialsZip(
  input: BundleMaterialsInput
): Promise<{ count: number; zipFilename: string }> {
  const { basicInfo, inspiration, unitPlan, lessonDesign, pptDeck, worksheet, expertReview } =
    input;
  const filenames = buildOfficialFilenames(basicInfo, inspiration);
  const zip = new JSZip();
  let fileCount = 0;

  // 1. 基本信息表
  const basic = await buildBasicInfoDocxBlob(basicInfo, inspiration);
  zip.file(basic.filename, basic.blob);
  fileCount += 1;

  // 2. 单元整体规划 + 单元结构图
  if (unitPlan) {
    const [unitDoc, unitJpg] = await Promise.all([
      buildUnitPlanDocxBlob(basicInfo, inspiration, unitPlan),
      renderUnitDiagramJpgBytes(unitPlan.structureDiagram),
    ]);
    zip.file(unitDoc.filename, unitDoc.blob);
    zip.file(filenames.unitDiagramJpg, unitJpg);
    fileCount += 2;
  }

  // 3. 课时教学设计 + 板书设计图
  if (lessonDesign) {
    const [lessonDoc, bbJpg] = await Promise.all([
      buildLessonDesignDocxBlob(basicInfo, inspiration, lessonDesign),
      renderBlackboardDiagramJpgBytes(lessonDesign.section9Blackboard.diagram),
    ]);
    zip.file(lessonDoc.filename, lessonDoc.blob);
    zip.file(filenames.blackboardDiagramJpg, bbJpg);
    fileCount += 2;
  }

  // 4. 课时教学课件 PPTX
  if (pptDeck) {
    const ppt = await buildPptxDeckBlob(basicInfo, inspiration, pptDeck);
    zip.file(ppt.filename, ppt.blob);
    fileCount += 1;
  }

  // 5. 学习任务单
  if (worksheet) {
    const ws = await buildWorksheetDocxBlob(basicInfo, inspiration, worksheet);
    zip.file(ws.filename, ws.blob);
    fileCount += 1;
  }

  // 6. 专家预审报告文本
  if (expertReview) {
    zip.file(
      'AI专家100分预审报告.txt',
      formatExpertReviewText(basicInfo, inspiration, expertReview)
    );
    fileCount += 1;
  }

  const safeName = (basicInfo.teacherName || '教师姓名').trim().replace(/[\\/:*?"<>|]/g, '_');
  const safeCase = (inspiration.caseTitle || '教学创新案例')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .slice(0, 48);
  const gradeShort = extractGradeShort(basicInfo.gradeBook);
  const zipFilename = `信息科技-初中-${gradeShort}-${basicInfo.topic}-${safeCase}-${safeName}-全套申报材料.zip`;

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  saveAs(zipBlob, zipFilename);

  return { count: fileCount, zipFilename };
}
