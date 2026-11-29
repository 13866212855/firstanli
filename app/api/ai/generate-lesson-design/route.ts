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
  LessonDesignPart1,
  LessonDesignPart2,
  LessonDesignPart3,
  LessonDesignPart4,
  hasBasicInfoAndInspiration,
  isLessonDesignPart1,
  isLessonDesignPart2,
  isLessonDesignPart3,
  isLessonDesignPart4,
  isPlainObject,
  isUnitPlan,
} from '@/lib/ai-validate';
import {
  LessonDesignData,
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  extractGradeShort,
} from '@/types/case-study';

export const maxDuration = 180;

type LessonStage = 'part1' | 'part2' | 'part3' | 'part4';

interface RequestPayload {
  stage?: LessonStage;
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  unitPlan: UnitPlanData | null;
  part1?: LessonDesignPart1 | null;
  part2?: LessonDesignPart2 | null;
  part3?: LessonDesignPart3 | null;
}

function isStage(value: unknown): value is LessonStage | undefined {
  return (
    value === undefined ||
    value === 'part1' ||
    value === 'part2' ||
    value === 'part3' ||
    value === 'part4'
  );
}

function buildContextHeader(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  unitPlan: UnitPlanData | null
): { header: string; gradeShort: string; volume: string; isTopic5AI: boolean } {
  const gradeShort = extractGradeShort(basicInfo.gradeBook);
  const volume = basicInfo.gradeBook.slice(3);
  const isTopic5AI = basicInfo.topic === '专题五';
  const unitContextText = unitPlan
    ? `【单元整体规划摘要】
- 课标依据：${unitPlan.curriculumAlignment.slice(0, 180)}
- 单元创新点：${unitPlan.innovations.map((i) => i.title).join('；')}`
    : '';

  const header = `【基础背景】
- 教师：${basicInfo.teacherName || '一线教师'}，单位：${basicInfo.province}${basicInfo.city} ${basicInfo.schoolName}
- 教材与年级：${basicInfo.textbookVersion} ${basicInfo.gradeBook}
- 所属专题：${basicInfo.topic}${isTopic5AI ? '（专题五：须落实AI伦理与合规要求）' : ''}
- 单元/课时：${inspiration.unitName} / ${inspiration.lessonName}
- 案例名称：${inspiration.caseTitle}
- 软硬件环境：${inspiration.hardwareEnv}
- 核心构想：${inspiration.coreIdea}
- 学情观察：${inspiration.studentObservation}
${unitContextText}`;

  return { header, gradeShort, volume, isTopic5AI };
}

/** 第 1 阶段：基础信息 + 第 1～3 项（课标、教材、学情） */
async function generatePart1(
  ai: ReturnType<typeof getGeminiClient>,
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  unitPlan: UnitPlanData | null
): Promise<LessonDesignPart1> {
  const { header, gradeShort, volume } = buildContextHeader(basicInfo, inspiration, unitPlan);
  const prompt = `你是精通《义务教育信息科技课程标准（2022年版）》的教研专家，正在生成《课时教学设计》（模板2）第 1 部分（基础信息与第 1～3 项）。请保持内容专业精准、语言精炼干练。

${header}

【输出规范】
0. documentTitle 严格为：${basicInfo.textbookVersion}${gradeShort}信息科技${volume}${inspiration.lessonName}教学设计；totalDurationMinutes 为 45；chapterInfo（35字内）说明所属单元及课时定位。
1. section1Curriculum：紧扣2022版课标第四学段内容与学业要求（120～160字）。
2. section2TextbookAnalysis（5字段，每字段 40～70字）：unitPosition、competencyValue、progression、techImplementation（贴合本校条件）、aiComplianceNote（AI合规或常规数据安全）。
3. section3StudentAnalysis（7维度，每字段 35～55字）：learningExperience、knowledgeReserve、abilityLevel、thinkingStyle、interestNeeds、developmentPath、difficultiesAndStrategies（结合试讲观察）。`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            documentTitle: { type: Type.STRING },
            totalDurationMinutes: { type: Type.INTEGER },
            chapterInfo: { type: Type.STRING },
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
            section3StudentAnalysis: {
              type: Type.OBJECT,
              properties: {
                learningExperience: { type: Type.STRING },
                knowledgeReserve: { type: Type.STRING },
                abilityLevel: { type: Type.STRING },
                thinkingStyle: { type: Type.STRING },
                interestNeeds: { type: Type.STRING },
                developmentPath: { type: Type.STRING },
                difficultiesAndStrategies: { type: Type.STRING },
              },
              required: [
                'learningExperience',
                'knowledgeReserve',
                'abilityLevel',
                'thinkingStyle',
                'interestNeeds',
                'developmentPath',
                'difficultiesAndStrategies',
              ],
            },
          },
          required: [
            'documentTitle',
            'totalDurationMinutes',
            'chapterInfo',
            'section1Curriculum',
            'section2TextbookAnalysis',
            'section3StudentAnalysis',
          ],
        },
      },
    });
    return parseAiJson(response.text, isLessonDesignPart1, '《课时教学设计》第1部分（课标、教材与学情）');
  }, 1);
}

/** 第 2 阶段：第 4～6 项（目标、重难点、创新点）+ 第 8 项（学习评价） */
async function generatePart2(
  ai: ReturnType<typeof getGeminiClient>,
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  unitPlan: UnitPlanData | null,
  part1: LessonDesignPart1
): Promise<LessonDesignPart2> {
  const { header } = buildContextHeader(basicInfo, inspiration, unitPlan);
  const prompt = `你是精通《义务教育信息科技课程标准（2022年版）》的教研专家，正在生成《课时教学设计》（模板2）第 2 部分（教学目标、重难点、创新点与学习评价）。请语言精炼精准。

${header}

【已生成的课标与学情焦点】
- 课标要求：${part1.section1Curriculum}
- 困难与对策：${part1.section3StudentAnalysis.difficultiesAndStrategies}

【输出规范】
4. section4Objectives（每条 45～65字，必须以“在本课学习结束时，学生能够……”开头）：informationAwareness、computationalThinking、digitalLearningAndInnovation、informationSocialResponsibility。
5. section5KeyDifficulties（每字段 45～75字）：keyPoints、difficultPoints。
6. section6Innovations：2～3 条具体可验证的创新点（每条 35～60字）。
8. section8Evaluation：
   - overview：80～110字，说明诊断性/过程性/表现性评价与“教—学—评”一致性。
   - rubricTable：3 个评价维度（每格 18～32字）：dimension、weight、levelExcellent、levelGood、levelNeedsWork。`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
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
            section5KeyDifficulties: {
              type: Type.OBJECT,
              properties: {
                keyPoints: { type: Type.STRING },
                difficultPoints: { type: Type.STRING },
              },
              required: ['keyPoints', 'difficultPoints'],
            },
            section6Innovations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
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
          },
          required: [
            'section4Objectives',
            'section5KeyDifficulties',
            'section6Innovations',
            'section8Evaluation',
          ],
        },
      },
    });
    return parseAiJson(response.text, isLessonDesignPart2, '《课时教学设计》第2部分（目标、重难点与评价）');
  }, 1);
}

/** 校正教学环节时长：保证整数且总和=45分钟，动手实践总计>=24分钟 */
function normalizeTeachingProcess(part3: LessonDesignPart3): LessonDesignPart3 {
  const rows = part3.section7TeachingProcess.rows.map((r) => ({
    ...r,
    durationMinutes: Math.max(2, Math.round(r.durationMinutes || 5)),
  }));
  const sum = () => rows.reduce((s, r) => s + r.durationMinutes, 0);
  // 若有动手环节，确保动手总时长 >= 24
  let handsOn = rows.filter((r) => r.isHandsOn).reduce((s, r) => s + r.durationMinutes, 0);
  if (handsOn < 24 && rows.some((r) => r.isHandsOn)) {
    const firstHands = rows.find((r) => r.isHandsOn)!;
    firstHands.durationMinutes += 24 - handsOn;
  }
  // 将总时长微调至严格 45 分钟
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
  return {
    section7TeachingProcess: {
      ...part3.section7TeachingProcess,
      rows,
    },
  };
}

/** 第 3 阶段（独立请求）：第 7 项 45 分钟 5 环节教学过程 + 设计意图 */
async function generatePart3(
  ai: ReturnType<typeof getGeminiClient>,
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  unitPlan: UnitPlanData | null,
  part1: LessonDesignPart1,
  part2: LessonDesignPart2
): Promise<LessonDesignPart3> {
  const { header } = buildContextHeader(basicInfo, inspiration, unitPlan);
  const prompt = `你是精通《义务教育信息科技课程标准（2022年版）》的教研专家，正在生成《课时教学设计》（模板2）第 3 部分：第 7 项《教学过程》（5个教学环节）与《设计意图》。

${header}

【已确定的目标与重难点】
- 核心目标：${JSON.stringify(part2.section4Objectives)}
- 重难点：${part2.section5KeyDifficulties.keyPoints} | ${part2.section5KeyDifficulties.difficultPoints}
- 本校条件：${part1.section2TextbookAnalysis.techImplementation}

【严格输出规范】
- section7TeachingProcess.rows：必须严格输出 **5 个**教学环节对象：
  1. 情境导入与问题拆解（5分钟，isHandsOn: false）
  2. 原理探究与方案设计（6分钟，isHandsOn: false）
  3. 动手实践与原型实现（15分钟，isHandsOn: true）
  4. 分组调试与参数优化（11分钟，isHandsOn: true）
  5. 展评总结与迁移拓展（8分钟，isHandsOn: false）
- 5 个环节 durationMinutes 之和严格为 45 分钟，且 isHandsOn: true 之和 ≥ 24 分钟（占 ≥50%）。
- 【精炼要求（极其重要）】：每行每个文本字段控制在 **28～55 字**，直击教学动作、核心提问、学生预设与可测产出，不要写长篇空话。
- designIntent：110～150 字说明如何围绕大概念推进并保障 ≥50% 动手时间。`;

  const raw = await withRetry(async () => {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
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
          },
          required: ['section7TeachingProcess'],
        },
      },
    });
    return parseAiJson(response.text, isLessonDesignPart3, '《课时教学设计》第3部分（45分钟教学过程）');
  }, 1);

  return normalizeTeachingProcess(raw);
}

/** 第 4 阶段：第 9～12 项（板书思维路径图、学习资源、反思、分层作业） */
async function generatePart4(
  ai: ReturnType<typeof getGeminiClient>,
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  unitPlan: UnitPlanData | null,
  part2: LessonDesignPart2,
  part3: LessonDesignPart3
): Promise<LessonDesignPart4> {
  const { header, isTopic5AI } = buildContextHeader(basicInfo, inspiration, unitPlan);
  const processSummary = part3.section7TeachingProcess.rows
    .map((r) => `${r.phaseName}(${r.durationMinutes}m${r.isHandsOn ? '·实践' : ''})`)
    .join(' → ');

  const prompt = `你是精通《义务教育信息科技课程标准（2022年版）》的教研专家，正在生成《课时教学设计》（模板2）第 4 部分（第 9～12 项：板书、资源、反思与作业）。请精炼精准。

${header}

【前序教学脉络】
- 创新点：${part2.section6Innovations.join('；')}
- 教学流程：${processSummary}

【输出规范】
9. section9Blackboard：
   - textLayout：简明结构化文字板书（80～120字）。
   - diagram：mainTitle、drivingQuestion（一句话）、columns（3～4 列，每列 stageTitle 与 2～3 条简短 nodes，每条12字内）、coreTakeaway（一句话金句）。
10. section10Resources：physicalEnvironment（3 条，每条15～28字）、virtualEnvironment（3 条，每条15～28字）。
11. section11Reflection：
   - generalReflection（55～85字）、improvementPlan（55～85字）。
   - ${
     isTopic5AI
       ? '专题五强制要求（每项65～100字）：aiEthicsRiskPoints（伦理风险）、aiGuidanceAndCompliance（脱敏与人工核验措施）、aiLiteracyObservation（AI素养观察）。'
       : 'aiEthicsRiskPoints、aiGuidanceAndCompliance、aiLiteracyObservation 各 35～55 字说明数字化安全规范。'
   }
12. section12Homework：
   - overallIntent、assessmentIdea、keyAbilityFocus、difficultyAndNotes（含安全提示），每字段 35～55 字。
   - mandatoryTasks（2 条必做巩固任务）、optionalTasks（2 条选做拓展任务），每条 30～55 字。`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            section9Blackboard: {
              type: Type.OBJECT,
              properties: {
                textLayout: { type: Type.STRING },
                diagram: {
                  type: Type.OBJECT,
                  properties: {
                    mainTitle: { type: Type.STRING },
                    drivingQuestion: { type: Type.STRING },
                    columns: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          stageTitle: { type: Type.STRING },
                          nodes: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                          },
                        },
                        required: ['stageTitle', 'nodes'],
                      },
                    },
                    coreTakeaway: { type: Type.STRING },
                  },
                  required: ['mainTitle', 'drivingQuestion', 'columns', 'coreTakeaway'],
                },
              },
              required: ['textLayout', 'diagram'],
            },
            section10Resources: {
              type: Type.OBJECT,
              properties: {
                physicalEnvironment: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                virtualEnvironment: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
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
            section12Homework: {
              type: Type.OBJECT,
              properties: {
                overallIntent: { type: Type.STRING },
                assessmentIdea: { type: Type.STRING },
                keyAbilityFocus: { type: Type.STRING },
                difficultyAndNotes: { type: Type.STRING },
                mandatoryTasks: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                optionalTasks: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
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
            'section9Blackboard',
            'section10Resources',
            'section11Reflection',
            'section12Homework',
          ],
        },
      },
    });
    return parseAiJson(response.text, isLessonDesignPart4, '《课时教学设计》第4部分（板书、反思与作业）');
  }, 1);
}

export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody<RequestPayload>(
      req,
      (d): d is RequestPayload =>
        isPlainObject(d) &&
        hasBasicInfoAndInspiration(d) &&
        isStage(d.stage) &&
        (d.unitPlan === null || d.unitPlan === undefined || isUnitPlan(d.unitPlan))
    );

    const ai = getGeminiClient();
    const { stage, basicInfo, inspiration, unitPlan, part1, part2, part3 } = body;

    if (stage === 'part1') {
      const p1 = await generatePart1(ai, basicInfo, inspiration, unitPlan);
      return NextResponse.json(p1);
    }

    if (stage === 'part2') {
      if (!isLessonDesignPart1(part1)) {
        return NextResponse.json(
          { error: '缺少第 1 阶段课标与学情数据，请从第 1 阶段重新生成。' },
          { status: 400 }
        );
      }
      const p2 = await generatePart2(ai, basicInfo, inspiration, unitPlan, part1);
      return NextResponse.json(p2);
    }

    if (stage === 'part3') {
      if (!isLessonDesignPart1(part1) || !isLessonDesignPart2(part2)) {
        return NextResponse.json(
          { error: '缺少前两阶段分析与目标数据，请重新分段生成。' },
          { status: 400 }
        );
      }
      const p3 = await generatePart3(ai, basicInfo, inspiration, unitPlan, part1, part2);
      return NextResponse.json(p3);
    }

    if (stage === 'part4') {
      if (!isLessonDesignPart2(part2) || !isLessonDesignPart3(part3)) {
        return NextResponse.json(
          { error: '缺少第 2、3 阶段教学过程数据，请重新分段生成。' },
          { status: 400 }
        );
      }
      const p4 = await generatePart4(ai, basicInfo, inspiration, unitPlan, part2, part3);
      return NextResponse.json(p4);
    }

    // 兼容无 stage 参数的直接调用：服务端依次执行 4 段并合并返回
    const p1 = await generatePart1(ai, basicInfo, inspiration, unitPlan);
    const p2 = await generatePart2(ai, basicInfo, inspiration, unitPlan, p1);
    const p3 = await generatePart3(ai, basicInfo, inspiration, unitPlan, p1, p2);
    const p4 = await generatePart4(ai, basicInfo, inspiration, unitPlan, p2, p3);
    const full: LessonDesignData = { ...p1, ...p2, ...p3, ...p4 };
    return NextResponse.json(full);
  } catch (error) {
    const { message, status } = extractApiErrorMessage(error);
    return NextResponse.json({ error: message }, { status });
  }
}
