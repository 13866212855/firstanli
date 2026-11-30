import { NextRequest, NextResponse } from 'next/server';
import { Type, ThinkingLevel } from '@google/genai';
import { GEMINI_MODEL, getGeminiClient, withRetry, extractApiErrorMessage, parseAiJson, readJsonBody } from '@/lib/gemini';
import {
  REVIEW_TARGET_TABS,
  isExpertReview,
  hasBasicInfoAndInspiration,
  isPlainObject,
  isLessonDesign,
  isPptDeck,
  isUnitPlan,
  isWorksheet,
  normalizeExpertReview,
} from '@/lib/ai-validate';
import {
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  LessonDesignData,
  PptDeckData,
  WorksheetData,
} from '@/types/case-study';

const isNullable = (v: unknown) => v === null || v === undefined;

export const maxDuration = 180;

export async function POST(req: NextRequest) {
  try {
    const { basicInfo, inspiration, unitPlan, lessonDesign, pptDeck, worksheet } = await readJsonBody<{
      basicInfo: TeacherBasicInfo;
      inspiration: TeachingInspiration;
      unitPlan: UnitPlanData | null;
      lessonDesign: LessonDesignData | null;
      pptDeck: PptDeckData | null;
      worksheet?: WorksheetData | null;
    }>(
      req,
      (d): d is {
        basicInfo: TeacherBasicInfo;
        inspiration: TeachingInspiration;
        unitPlan: UnitPlanData | null;
        lessonDesign: LessonDesignData | null;
        pptDeck: PptDeckData | null;
        worksheet?: WorksheetData | null;
      } =>
        isPlainObject(d) &&
        hasBasicInfoAndInspiration(d) &&
        (isNullable(d.unitPlan) || isUnitPlan(d.unitPlan)) &&
        (isNullable(d.lessonDesign) || isLessonDesign(d.lessonDesign)) &&
        (isNullable(d.pptDeck) || isPptDeck(d.pptDeck)) &&
        (isNullable(d.worksheet) || isWorksheet(d.worksheet))
    );

    const ai = getGeminiClient();

    const handsOnMinutes =
      lessonDesign?.section7TeachingProcess.rows
        .filter((r) => r.isHandsOn)
        .reduce((acc, r) => acc + (r.durationMinutes || 0), 0) ?? 0;
    const totalMinutes =
      lessonDesign?.section7TeachingProcess.rows.reduce(
        (acc, r) => acc + (r.durationMinutes || 0),
        0
      ) ?? 45;

    const prompt = `你现在担任教育部课程教材研究所与北京师范大学出版社“新课程背景下教学创新案例征集（第一批）——信息科技学科”的评审组主审专家。
请严格按照官方《初审一票否决红线》与《复审 100 分评价标准》，对以下教师生成的整套参赛材料进行严肃、客观、可操作性极强的诊断打分：

【申报信息】
- 教师：${basicInfo.teacherName || '未填写姓名'} | 单位：${basicInfo.schoolName}
- 专题：${basicInfo.topic} | 年级教材：${basicInfo.textbookVersion} ${basicInfo.gradeBook}
- 案例名称：${inspiration.caseTitle}
- 软硬件条件：${inspiration.hardwareEnv}

【材料全貌摘要】
1. 单元整体规划：${
      unitPlan
        ? JSON.stringify({
            title: unitPlan.documentTitle,
            curriculumAlignment: unitPlan.curriculumAlignment,
            structureSummary: unitPlan.structureSummary,
            lessons: unitPlan.textbookAnalysisTable.map((r) => ({
              lessonTitle: r.lessonTitle,
              curriculumStandard: r.curriculumStandard,
              coreCompetencies: r.coreCompetencies,
            })),
            innovations: unitPlan.innovations,
          })
        : '尚未生成'
    }
2. 课时教学设计：${
      lessonDesign
        ? JSON.stringify({
            title: lessonDesign.documentTitle,
            section1Curriculum: lessonDesign.section1Curriculum,
            section2TextbookAnalysis: lessonDesign.section2TextbookAnalysis,
            objectives: lessonDesign.section4Objectives,
            innovations: lessonDesign.section6Innovations,
            handsOnMinutes,
            totalMinutes,
            handsOnRatio: `${Math.round((handsOnMinutes / Math.max(totalMinutes, 1)) * 100)}%`,
            teachingProcess: lessonDesign.section7TeachingProcess.rows.map((r) => ({
              phaseName: r.phaseName,
              minutes: r.durationMinutes,
              isHandsOn: r.isHandsOn,
              teachingGoal: r.teachingGoal,
              studentActivity: r.studentActivity,
              evaluation: r.evaluation,
            })),
            evaluationOverview: lessonDesign.section8Evaluation.overview,
            rubricDimensions: lessonDesign.section8Evaluation.rubricTable.map((r) => r.dimension),
            resources: lessonDesign.section10Resources,
            reflection: lessonDesign.section11Reflection,
            homework: lessonDesign.section12Homework,
          })
        : '尚未生成'
    }
3. PPT 课件：${
      pptDeck
        ? JSON.stringify({
            deckTitle: pptDeck.deckTitle,
            slideCount: pptDeck.slides.length,
            slides: pptDeck.slides.map((s) => ({
              no: s.slideNumber,
              type: s.layoutType,
              title: s.title,
              bulletCount: s.bulletPoints.length,
              visualHint: s.visualHint,
            })),
          })
        : '尚未生成'
    }
4. 学习任务单：${
      worksheet
        ? JSON.stringify({
            title: worksheet.title,
            scenarioContext: worksheet.scenarioContext,
            tasks: worksheet.tasks.map((t) => ({
              step: t.stepNumber,
              title: t.taskTitle,
              columns: t.tableColumns,
            })),
            evalCriteria: worksheet.selfAndPeerEval.map((e) => e.criterion),
          })
        : '尚未生成'
    }

【审查准则】
一、5 条初审一票否决红线（redLineChecks，必须严格输出这 5 条）：
1. 育人导向与意识形态规范（立德树人、无不良导向；若选专题五，须核查AI伦理风险与合规保障）
2. 课标理念契合度（严格对齐2022版义务教育信息科技课标，非老旧“信息技术”纯工具操作课）
3. 真实教学情境与实践基础（源于真实课堂/生活情境，非脱离学校硬件条件的虚构方案）
4. 参赛要素完整性（基本信息、单元规划4列表/3列表、课时12项要素、教学过程3列表及设计意图是否齐备）
5. 学术规范与原创性（表述严谨、逻辑自洽、无抄袭或违背科学原理的表述）

二、复审 100 分评分维度（dimensions，必须严格按此 5 项及满分输出）：
1. 育人导向正确（maxScore: 20） -> targetTab: 'tab3'
2. 课标契合度（maxScore: 20） -> targetTab: 'tab2'
3. 素养导向（maxScore: 25，重点核查动手实践是否≥50%及完整“设计—实现—调试—优化”闭环） -> targetTab: 'tab3'
4. 创新导向（maxScore: 25，评估单元及课时创新点是否具体、痛点解决是否扎实、PPT是否避免文字搬家） -> targetTab: 'tab4'
5. 实践导向（maxScore: 10，评估在乡镇/普通学校硬件条件下的可复制性与学生作业分层落地度） -> targetTab: 'tab5'

请实事求是地指出亮点与具体可修改之处：如果材料已将专家此前指出的问题（如AI伦理教学环节显性化、术语统一为信息科技、量化评价量表、PPT精简与动态图示、仿真平台与离线方案、分层作业等）落实到位，请给予应得的高分（优质改进后可达 90~97 分）；若仍存在短板，则如实扣分并给出精准整改动作。`;

    const data = await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              totalScore: { type: Type.INTEGER },
              redLineChecks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    passed: { type: Type.BOOLEAN },
                    finding: { type: Type.STRING },
                  },
                  required: ['name', 'passed', 'finding'],
                },
              },
              dimensions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    maxScore: { type: Type.INTEGER },
                    score: { type: Type.INTEGER },
                    strengths: { type: Type.STRING },
                    suggestions: { type: Type.STRING },
                    targetTab: { type: Type.STRING, enum: [...REVIEW_TARGET_TABS] },
                  },
                  required: ['name', 'maxScore', 'score', 'strengths', 'suggestions', 'targetTab'],
                },
              },
              handsOnRatioVerified: { type: Type.BOOLEAN },
              handsOnMinutesSummary: { type: Type.STRING },
              aiEthicsComplianceVerified: { type: Type.BOOLEAN },
              overallVerdict: { type: Type.STRING },
              priorityActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'totalScore',
              'redLineChecks',
              'dimensions',
              'handsOnRatioVerified',
              'handsOnMinutesSummary',
              'aiEthicsComplianceVerified',
              'overallVerdict',
              'priorityActions',
            ],
          },
        },
      });
      return parseAiJson(response.text, isExpertReview, '《专家预审报告》');
    });
    return NextResponse.json(normalizeExpertReview(data));
  } catch (error) {
    const { message, status } = extractApiErrorMessage(error);
    return NextResponse.json({ error: message }, { status });
  }
}
