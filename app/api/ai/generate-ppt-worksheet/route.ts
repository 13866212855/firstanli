import { NextRequest, NextResponse } from 'next/server';
import { Type, ThinkingLevel } from '@google/genai';
import { GEMINI_MODEL, getGeminiClient, withRetry, extractApiErrorMessage, parseAiJson, readJsonBody } from '@/lib/gemini';
import { isPlainObject, isPptDeck, isWorksheet, isLessonDesign, hasBasicInfoAndInspiration, normalizePptSlide } from '@/lib/ai-validate';
import {
  TeacherBasicInfo,
  TeachingInspiration,
  LessonDesignData,
  PptDeckData,
  WorksheetData,
} from '@/types/case-study';

export const maxDuration = 180;

export async function POST(req: NextRequest) {
  try {
    const { basicInfo, inspiration, lessonDesign } = await readJsonBody<{
      basicInfo: TeacherBasicInfo;
      inspiration: TeachingInspiration;
      lessonDesign: LessonDesignData | null;
    }>(
      req,
      (d): d is {
        basicInfo: TeacherBasicInfo;
        inspiration: TeachingInspiration;
        lessonDesign: LessonDesignData | null;
      } =>
        isPlainObject(d) &&
        hasBasicInfoAndInspiration(d) &&
        (d.lessonDesign === null || d.lessonDesign === undefined || isLessonDesign(d.lessonDesign))
    );

    const ai = getGeminiClient();

    const lessonSummary = lessonDesign
      ? `【课时教学设计核心脉络】
- 标题：${lessonDesign.documentTitle}
- 教学目标：${JSON.stringify(lessonDesign.section4Objectives)}
- 教学过程环节：${lessonDesign.section7TeachingProcess.rows
          .map((r) => `${r.phaseName}(${r.durationMinutes}分钟): ${r.studentActivity}`)
          .join('\n')}
- 评价量表：${JSON.stringify(lessonDesign.section8Evaluation.rubricTable)}
- 作业设计：必做 ${lessonDesign.section12Homework.mandatoryTasks.join('；')} | 选做 ${lessonDesign.section12Homework.optionalTasks.join('；')}`
      : '';

    const prompt = `你是一名精通信息科技课堂多媒体视觉设计与学案编制的名师工作室专家。
请基于以下课时的教学设计，同步生成两份参赛核心配套材料：
1. 《课时教学课件》（pptDeck）：严格对齐“模板 3”要求，共 **12 页**（10-14页之间），坚决拒绝“教材或教案文字搬家”！每页保留精炼关键词与核心提示（每条 bulletPoints 控制在 20 字以内，3-5 条），明确呈现流程图示/任务卡片布局、配图建议占位描述（imagePlaceholderDesc），并在 speakerNotes 中写出详细的教师课堂口语引导语！
2. 《学生课堂学习任务单》（worksheet）：1-2 页即可直接打印发给初中生使用的课堂学案，包含真实情境任务、3 个递进式课堂探究步骤（含学生实验/调试记录表格列定义）、学生自评与同伴互评量表、以及课后思考题。

【基本信息】
- 教师与单位：${basicInfo.teacherName || '一线教师'} · ${basicInfo.schoolName}
- 年级教材：${basicInfo.textbookVersion} ${basicInfo.gradeBook}
- 案例名称：${inspiration.caseTitle}
- 单元与课时：${inspiration.unitName} - ${inspiration.lessonName}
- 软硬件环境：${inspiration.hardwareEnv}

${lessonSummary}

layoutType 必须从以下 8 种严格挑选：
"封面页" | "情境导入页" | "目标导航页" | "概念图解页" | "任务驱动页" | "实验调试页" | "评价量规页" | "总结拓展页"`;

    const data = await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              pptDeck: {
                type: Type.OBJECT,
                properties: {
                  deckTitle: { type: Type.STRING },
                  slides: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        slideNumber: { type: Type.INTEGER },
                        layoutType: { type: Type.STRING, enum: [
                          '封面页',
                          '情境导入页',
                          '目标导航页',
                          '概念图解页',
                          '任务驱动页',
                          '实验调试页',
                          '评价量规页',
                          '总结拓展页',
                        ] },
                        title: { type: Type.STRING },
                        subtitle: { type: Type.STRING },
                        bulletPoints: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        visualHint: { type: Type.STRING },
                        imagePlaceholderDesc: { type: Type.STRING },
                        speakerNotes: { type: Type.STRING },
                      },
                      required: [
                        'slideNumber',
                        'layoutType',
                        'title',
                        'subtitle',
                        'bulletPoints',
                        'visualHint',
                        'imagePlaceholderDesc',
                        'speakerNotes',
                      ],
                    },
                  },
                },
                required: ['deckTitle', 'slides'],
              },
              worksheet: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  scenarioContext: { type: Type.STRING },
                  studentInfoLine: { type: Type.STRING },
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        stepNumber: { type: Type.STRING },
                        taskTitle: { type: Type.STRING },
                        guidance: { type: Type.STRING },
                        recordPrompt: { type: Type.STRING },
                        tableColumns: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        emptyRowCount: { type: Type.INTEGER },
                      },
                      required: [
                        'stepNumber',
                        'taskTitle',
                        'guidance',
                        'recordPrompt',
                        'tableColumns',
                        'emptyRowCount',
                      ],
                    },
                  },
                  selfAndPeerEval: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        criterion: { type: Type.STRING },
                        selfCheckPrompt: { type: Type.STRING },
                        peerCommentPrompt: { type: Type.STRING },
                      },
                      required: ['criterion', 'selfCheckPrompt', 'peerCommentPrompt'],
                    },
                  },
                  reflectionQuestion: { type: Type.STRING },
                },
                required: [
                  'title',
                  'scenarioContext',
                  'studentInfoLine',
                  'tasks',
                  'selfAndPeerEval',
                  'reflectionQuestion',
                ],
              },
            },
            required: ['pptDeck', 'worksheet'],
          },
        },
      });
      return parseAiJson(
        response.text,
        (d): d is { pptDeck: PptDeckData; worksheet: WorksheetData } =>
          isPlainObject(d) && isPptDeck(d.pptDeck) && isWorksheet(d.worksheet),
        '《课时教学课件》与《学习任务单》'
      );
    });
    return NextResponse.json({
      pptDeck: { ...data.pptDeck, slides: data.pptDeck.slides.map(normalizePptSlide) },
      worksheet: data.worksheet,
    });
  } catch (error) {
    const { message, status } = extractApiErrorMessage(error);
    return NextResponse.json({ error: message }, { status });
  }
}
