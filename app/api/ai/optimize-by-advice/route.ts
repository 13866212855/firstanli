import { NextRequest, NextResponse } from 'next/server';
import { Type, ThinkingLevel } from '@google/genai';
import {
  GEMINI_MODEL,
  getGeminiClient,
  withRetry,
  extractApiErrorMessage,
  parseAiJson,
  readJsonBody,
} from '@/lib/gemini';
import {
  hasBasicInfoAndInspiration,
  isLessonDesign,
  isPlainObject,
  isPptDeck,
  isReviewTargetTab,
  isUnitPlan,
  isWorksheet,
  normalizePptSlide,
  normalizeTeachingProcessRows,
  ReviewTargetTab,
} from '@/lib/ai-validate';
import {
  LessonDesignData,
  PptDeckData,
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  WorksheetData,
} from '@/types/case-study';

export const maxDuration = 180;

interface OptimizeRequest {
  dimensionName: string;
  score: number;
  maxScore: number;
  strengths: string;
  suggestions: string;
  targetTab: ReviewTargetTab;
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  unitPlan: UnitPlanData | null;
  lessonDesign: LessonDesignData | null;
  pptDeck: PptDeckData | null;
  worksheet: WorksheetData | null;
}

const isNullable = (v: unknown) => v === null || v === undefined;

const isOptimizeRequest = (d: unknown): d is OptimizeRequest =>
  isPlainObject(d) &&
  typeof d.dimensionName === 'string' &&
  typeof d.suggestions === 'string' &&
  d.suggestions.trim().length > 0 &&
  isReviewTargetTab(d.targetTab) &&
  hasBasicInfoAndInspiration(d) &&
  (isNullable(d.unitPlan) || isUnitPlan(d.unitPlan)) &&
  (isNullable(d.lessonDesign) || isLessonDesign(d.lessonDesign)) &&
  (isNullable(d.pptDeck) || isPptDeck(d.pptDeck)) &&
  (isNullable(d.worksheet) || isWorksheet(d.worksheet));

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody<OptimizeRequest>(req, isOptimizeRequest, 'AI 针对性优化请求');
    const {
      dimensionName,
      score,
      maxScore,
      strengths,
      suggestions,
      targetTab,
      basicInfo,
      inspiration,
      unitPlan,
      lessonDesign,
      pptDeck,
      worksheet,
    } = body;

    const ai = getGeminiClient();

    const baseHeader = `【评审优化任务】
- 优化维度：${dimensionName}（当前得分 ${score} / ${maxScore} 分）
- 必须保留的原有亮点：${strengths}
- 专家组打磨建议（本次必须逐条落到实处，确保下次专家评审明显提分）：${suggestions}
- 学科与案例背景：${basicInfo.textbookVersion} ${basicInfo.gradeBook} · ${basicInfo.topic} · ${inspiration.caseTitle}
- 软硬件环境：${inspiration.hardwareEnv}`;

    // 1) tab2 -> 优化《单元整体规划》
    if (targetTab === 'tab2') {
      if (!unitPlan) {
        return NextResponse.json(
          { error: '尚未生成《单元整体规划》，请先生成后再针对该条建议优化。' },
          { status: 400 }
        );
      }

      const prompt = `你是中国《义务教育信息科技课程标准（2022年版）》教学创新案例评审与教研优化专家。
请严格根据专家打磨建议，定向升级以下《单元整体规划》，同时完整保留原有亮点。

${baseHeader}

【当前单元整体规划 JSON】
${JSON.stringify(unitPlan)}

【优化要求】
1. 逐条落实“专家组打磨建议”中的具体改进动作（如统一术语为“信息科技”、强化安全/伦理或课标内容条款对应、细化目标映射与创新点痛点解决等）。
2. 保持 documentTitle 与 structureDiagram 结构完整、逻辑自洽。
3. optimizationSummary 用 1～2 句话（40～80字）概括本次具体修改了哪些内容。`;

      const patched = await withRetry(async () => {
        const response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                optimizationSummary: { type: Type.STRING },
                curriculumAlignment: { type: Type.STRING },
                textbookAnalysisTable: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      lessonTitle: { type: Type.STRING },
                      mainContent: { type: Type.STRING },
                      curriculumStandard: { type: Type.STRING },
                      coreCompetencies: { type: Type.STRING },
                    },
                    required: ['lessonTitle', 'mainContent', 'curriculumStandard', 'coreCompetencies'],
                  },
                },
                structureSummary: { type: Type.STRING },
                goalMappingTable: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      unitGoal: { type: Type.STRING },
                      lessonContent: { type: Type.STRING },
                      lessonGoal: { type: Type.STRING },
                    },
                    required: ['unitGoal', 'lessonContent', 'lessonGoal'],
                  },
                },
                innovations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      whatsNew: { type: Type.STRING },
                      painPointSolved: { type: Type.STRING },
                    },
                    required: ['title', 'whatsNew', 'painPointSolved'],
                  },
                },
              },
              required: [
                'optimizationSummary',
                'curriculumAlignment',
                'textbookAnalysisTable',
                'structureSummary',
                'goalMappingTable',
                'innovations',
              ],
            },
          },
        });
        return parseAiJson(
          response.text,
          (d): d is Pick<
            UnitPlanData,
            | 'curriculumAlignment'
            | 'textbookAnalysisTable'
            | 'structureSummary'
            | 'goalMappingTable'
            | 'innovations'
          > & { optimizationSummary: string } =>
            isPlainObject(d) &&
            typeof d.optimizationSummary === 'string' &&
            typeof d.curriculumAlignment === 'string' &&
            Array.isArray(d.textbookAnalysisTable) &&
            Array.isArray(d.goalMappingTable) &&
            Array.isArray(d.innovations),
          '《单元整体规划》针对性优化结果'
        );
      }, 1);

      const updatedUnitPlan: UnitPlanData = {
        ...unitPlan,
        curriculumAlignment: patched.curriculumAlignment,
        textbookAnalysisTable: patched.textbookAnalysisTable,
        structureSummary: patched.structureSummary,
        goalMappingTable: patched.goalMappingTable,
        innovations: patched.innovations,
      };

      return NextResponse.json({
        updatedTarget: 'unitPlan',
        unitPlan: updatedUnitPlan,
        optimizationSummary: patched.optimizationSummary,
      });
    }

    // 2) tab3 -> 优化《课时教学设计》核心模块
    if (targetTab === 'tab3') {
      if (!lessonDesign) {
        return NextResponse.json(
          { error: '尚未生成《课时教学设计》，请先生成后再针对该条建议优化。' },
          { status: 400 }
        );
      }

      const prompt = `你是中国《义务教育信息科技课程标准（2022年版）》教学创新案例评审与教研优化专家。
请严格根据专家打磨建议，定向升级以下《课时教学设计》的相关部分，同时完整保留原有亮点（尤其是动手实践占比 ≥50% 与清晰闭环）。

${baseHeader}

【当前课时教学设计关键内容】
${JSON.stringify({
  section1Curriculum: lessonDesign.section1Curriculum,
  section2TextbookAnalysis: lessonDesign.section2TextbookAnalysis,
  section4Objectives: lessonDesign.section4Objectives,
  section6Innovations: lessonDesign.section6Innovations,
  section7TeachingProcess: lessonDesign.section7TeachingProcess,
  section8Evaluation: lessonDesign.section8Evaluation,
  section10Resources: lessonDesign.section10Resources,
  section11Reflection: lessonDesign.section11Reflection,
  section12Homework: lessonDesign.section12Homework,
})}

【优化要求】
1. 必须将专家建议中的具体整改动作真正写入对应部分（例如：若提到育人价值辨析/AI伦理，必须写入 section4Objectives、section7TeachingProcess 的课堂活动与板书/反思中；若提到量化评价指标，必须在 section8Evaluation.rubricTable 和过程 evaluation 中量化；若提到学生自主设计空间或仿真平台/安全动作，必须落入 teachingProcess 与 section2/section10）。
2. section7TeachingProcess.rows 必须保持 5 个完整环节，durationMinutes 均为整数且总和=45分钟，isHandsOn=true 的实践环节总时长 ≥24 分钟。
3. 术语统一使用“信息科技”，避免老旧“信息技术”表述。
4. optimizationSummary 用 1～2 句话（40～80字）概括本次具体增强了哪些内容。`;

      const patched = await withRetry(async () => {
        const response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                optimizationSummary: { type: Type.STRING },
                section1Curriculum: { type: Type.STRING },
                section2TextbookAnalysis: {
                  type: Type.OBJECT,
                  properties: {
                    unitPosition: { type: Type.STRING },
                    competencyValue: { type: Type.STRING },
                    progression: { type: Type.STRING },
                    techImplementation: { type: Type.STRING },
                    aiComplianceNote: { type: Type.STRING },
                  },
                  required: [
                    'unitPosition',
                    'competencyValue',
                    'progression',
                    'techImplementation',
                    'aiComplianceNote',
                  ],
                },
                section4Objectives: {
                  type: Type.OBJECT,
                  properties: {
                    informationAwareness: { type: Type.STRING },
                    computationalThinking: { type: Type.STRING },
                    digitalLearningAndInnovation: { type: Type.STRING },
                    informationSocialResponsibility: { type: Type.STRING },
                  },
                  required: [
                    'informationAwareness',
                    'computationalThinking',
                    'digitalLearningAndInnovation',
                    'informationSocialResponsibility',
                  ],
                },
                section6Innovations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                section7TeachingProcess: {
                  type: Type.OBJECT,
                  properties: {
                    rows: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          phaseName: { type: Type.STRING },
                          durationMinutes: { type: Type.INTEGER },
                          isHandsOn: { type: Type.BOOLEAN },
                          teachingGoal: { type: Type.STRING },
                          teacherSpeech: { type: Type.STRING },
                          teacherQuestions: { type: Type.STRING },
                          expectedStudentAnswers: { type: Type.STRING },
                          studentActivity: { type: Type.STRING },
                          evaluation: { type: Type.STRING },
                        },
                        required: [
                          'phaseName',
                          'durationMinutes',
                          'isHandsOn',
                          'teachingGoal',
                          'teacherSpeech',
                          'teacherQuestions',
                          'expectedStudentAnswers',
                          'studentActivity',
                          'evaluation',
                        ],
                      },
                    },
                    designIntent: { type: Type.STRING },
                  },
                  required: ['rows', 'designIntent'],
                },
                section8Evaluation: {
                  type: Type.OBJECT,
                  properties: {
                    overview: { type: Type.STRING },
                    rubricTable: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          dimension: { type: Type.STRING },
                          weight: { type: Type.STRING },
                          levelExcellent: { type: Type.STRING },
                          levelGood: { type: Type.STRING },
                          levelNeedsWork: { type: Type.STRING },
                        },
                        required: [
                          'dimension',
                          'weight',
                          'levelExcellent',
                          'levelGood',
                          'levelNeedsWork',
                        ],
                      },
                    },
                  },
                  required: ['overview', 'rubricTable'],
                },
                section10Resources: {
                  type: Type.OBJECT,
                  properties: {
                    physicalEnvironment: { type: Type.ARRAY, items: { type: Type.STRING } },
                    virtualEnvironment: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['physicalEnvironment', 'virtualEnvironment'],
                },
                section11Reflection: {
                  type: Type.OBJECT,
                  properties: {
                    generalReflection: { type: Type.STRING },
                    improvementPlan: { type: Type.STRING },
                    aiEthicsRiskPoints: { type: Type.STRING },
                    aiGuidanceAndCompliance: { type: Type.STRING },
                    aiLiteracyObservation: { type: Type.STRING },
                  },
                  required: [
                    'generalReflection',
                    'improvementPlan',
                    'aiEthicsRiskPoints',
                    'aiGuidanceAndCompliance',
                    'aiLiteracyObservation',
                  ],
                },
              },
              required: [
                'optimizationSummary',
                'section1Curriculum',
                'section2TextbookAnalysis',
                'section4Objectives',
                'section6Innovations',
                'section7TeachingProcess',
                'section8Evaluation',
                'section10Resources',
                'section11Reflection',
              ],
            },
          },
        });
        return parseAiJson(
          response.text,
          (d): d is Pick<
            LessonDesignData,
            | 'section1Curriculum'
            | 'section2TextbookAnalysis'
            | 'section4Objectives'
            | 'section6Innovations'
            | 'section7TeachingProcess'
            | 'section8Evaluation'
            | 'section10Resources'
            | 'section11Reflection'
          > & { optimizationSummary: string } =>
            isPlainObject(d) &&
            typeof d.optimizationSummary === 'string' &&
            typeof d.section1Curriculum === 'string' &&
            isPlainObject(d.section2TextbookAnalysis) &&
            isPlainObject(d.section4Objectives) &&
            Array.isArray(d.section6Innovations) &&
            isPlainObject(d.section7TeachingProcess) &&
            Array.isArray(d.section7TeachingProcess.rows) &&
            d.section7TeachingProcess.rows.length >= 4 &&
            isPlainObject(d.section8Evaluation) &&
            isPlainObject(d.section10Resources) &&
            isPlainObject(d.section11Reflection),
          '《课时教学设计》针对性优化结果'
        );
      }, 1);

      const updatedLesson: LessonDesignData = {
        ...lessonDesign,
        section1Curriculum: patched.section1Curriculum,
        section2TextbookAnalysis: patched.section2TextbookAnalysis,
        section4Objectives: patched.section4Objectives,
        section6Innovations: patched.section6Innovations,
        section7TeachingProcess: {
          ...patched.section7TeachingProcess,
          rows: normalizeTeachingProcessRows(patched.section7TeachingProcess.rows),
        },
        section8Evaluation: patched.section8Evaluation,
        section10Resources: patched.section10Resources,
        section11Reflection: patched.section11Reflection,
      };

      return NextResponse.json({
        updatedTarget: 'lessonDesign',
        lessonDesign: updatedLesson,
        optimizationSummary: patched.optimizationSummary,
      });
    }

    // 3) tab4 -> 优化《课时教学课件》
    if (targetTab === 'tab4') {
      if (!pptDeck) {
        return NextResponse.json(
          { error: '尚未生成《课时教学课件》，请先生成后再针对该条建议优化。' },
          { status: 400 }
        );
      }

      const prompt = `你是中国初中信息科技课堂多媒体设计专家。
请严格根据专家打磨建议，定向升级以下《课时教学课件》（模板3），彻底杜绝文字搬家、强化动态图示与课堂引导，同时保留原有亮点。

${baseHeader}

【当前课件 JSON】
${JSON.stringify(pptDeck)}

【优化要求】
1. 保持 10～12 页清晰结构，每页 bulletPoints 精炼为 3 条以内、每条 ≤18 字，决不堆砌大段文字。
2. 针对专家建议在 visualHint 与 imagePlaceholderDesc 中强化动态交互图示/流程可视化/硬件连线或数据看板建议，并在 speakerNotes（35～60字）中体现精准提问与引导。
3. layoutType 必须严格从："封面页" | "情境导入页" | "目标导航页" | "概念图解页" | "任务驱动页" | "实验调试页" | "评价量规页" | "总结拓展页" 中选择。
4. optimizationSummary 用 1～2 句话（40～80字）概括本次课件优化内容。`;

      const patched = await withRetry(async () => {
        const response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                optimizationSummary: { type: Type.STRING },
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
                          layoutType: {
                            type: Type.STRING,
                            enum: [
                              '封面页',
                              '情境导入页',
                              '目标导航页',
                              '概念图解页',
                              '任务驱动页',
                              '实验调试页',
                              '评价量规页',
                              '总结拓展页',
                            ],
                          },
                          title: { type: Type.STRING },
                          subtitle: { type: Type.STRING },
                          bulletPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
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
              },
              required: ['optimizationSummary', 'pptDeck'],
            },
          },
        });
        return parseAiJson(
          response.text,
          (d): d is { optimizationSummary: string; pptDeck: PptDeckData } =>
            isPlainObject(d) &&
            typeof d.optimizationSummary === 'string' &&
            isPptDeck(d.pptDeck),
          '《课时教学课件》针对性优化结果'
        );
      }, 1);

      return NextResponse.json({
        updatedTarget: 'pptDeck',
        pptDeck: {
          ...patched.pptDeck,
          slides: patched.pptDeck.slides.map(normalizePptSlide),
        },
        optimizationSummary: patched.optimizationSummary,
      });
    }

    // 4) tab5 -> 优化《学习任务单》（及关联的实践环境/分层作业）
    if (!worksheet && !lessonDesign) {
      return NextResponse.json(
        { error: '尚未生成《学习任务单》或《课时教学设计》，请先生成后再优化。' },
        { status: 400 }
      );
    }

    const prompt = `你是中国初中信息科技实验与实践教学设计专家。
请严格根据专家打磨建议（重点关注乡镇/普通学校硬件可复制性、仿真平台具体名称与离线备用方案、学生课堂任务记录与分层作业落地度），定向优化以下材料，同时完整保留原有亮点。

${baseHeader}

【当前学习任务单】
${worksheet ? JSON.stringify(worksheet) : '尚未生成'}

【当前课时实践条件、资源与作业】
${
  lessonDesign
    ? JSON.stringify({
        techImplementation: lessonDesign.section2TextbookAnalysis.techImplementation,
        section10Resources: lessonDesign.section10Resources,
        section12Homework: lessonDesign.section12Homework,
      })
    : '尚未生成'
}

【优化要求】
1. 明确写出可落地的硬件/仿真平台名称、访问或本地安装方式，以及断网/无硬件时的离线备用方案。
2. 细化学生探究任务记录单与分层作业（必做基础达标 + 选做拓展迁移），包含安全操作提示。
3. optimizationSummary 用 1～2 句话（40～80字）概括本次优化内容。`;

    const patched = await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              optimizationSummary: { type: Type.STRING },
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
                        tableColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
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
              techImplementation: { type: Type.STRING },
              section10Resources: {
                type: Type.OBJECT,
                properties: {
                  physicalEnvironment: { type: Type.ARRAY, items: { type: Type.STRING } },
                  virtualEnvironment: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['physicalEnvironment', 'virtualEnvironment'],
              },
              section12Homework: {
                type: Type.OBJECT,
                properties: {
                  overallIntent: { type: Type.STRING },
                  assessmentIdea: { type: Type.STRING },
                  keyAbilityFocus: { type: Type.STRING },
                  difficultyAndNotes: { type: Type.STRING },
                  mandatoryTasks: { type: Type.ARRAY, items: { type: Type.STRING } },
                  optionalTasks: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  'overallIntent',
                  'assessmentIdea',
                  'keyAbilityFocus',
                  'difficultyAndNotes',
                  'mandatoryTasks',
                  'optionalTasks',
                ],
              },
            },
            required: [
              'optimizationSummary',
              'worksheet',
              'techImplementation',
              'section10Resources',
              'section12Homework',
            ],
          },
        },
      });
      return parseAiJson(
        response.text,
        (d): d is {
          optimizationSummary: string;
          worksheet: WorksheetData;
          techImplementation: string;
          section10Resources: LessonDesignData['section10Resources'];
          section12Homework: LessonDesignData['section12Homework'];
        } =>
          isPlainObject(d) &&
          typeof d.optimizationSummary === 'string' &&
          isWorksheet(d.worksheet) &&
          typeof d.techImplementation === 'string' &&
          isPlainObject(d.section10Resources) &&
          isPlainObject(d.section12Homework),
        '《学习任务单与实践条件》针对性优化结果'
      );
    }, 1);

    const updatedLesson = lessonDesign
      ? {
          ...lessonDesign,
          section2TextbookAnalysis: {
            ...lessonDesign.section2TextbookAnalysis,
            techImplementation: patched.techImplementation,
          },
          section10Resources: patched.section10Resources,
          section12Homework: patched.section12Homework,
        }
      : undefined;

    return NextResponse.json({
      updatedTarget: 'worksheet',
      worksheet: patched.worksheet,
      ...(updatedLesson ? { lessonDesign: updatedLesson } : {}),
      optimizationSummary: patched.optimizationSummary,
    });
  } catch (error) {
    const { message, status } = extractApiErrorMessage(error);
    return NextResponse.json({ error: message }, { status });
  }
}
