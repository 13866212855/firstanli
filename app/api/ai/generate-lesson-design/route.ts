import { NextRequest, NextResponse } from 'next/server';
import { Type, ThinkingLevel } from '@google/genai';
import { GEMINI_MODEL, getGeminiClient, withRetry, extractApiErrorMessage, parseAiJson, readJsonBody } from '@/lib/gemini';
import { isLessonDesign, hasBasicInfoAndInspiration, isPlainObject, isUnitPlan } from '@/lib/ai-validate';
import {
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  extractGradeShort,
} from '@/types/case-study';

export const maxDuration = 180;

export async function POST(req: NextRequest) {
  try {
    const { basicInfo, inspiration, unitPlan } = await readJsonBody<{
      basicInfo: TeacherBasicInfo;
      inspiration: TeachingInspiration;
      unitPlan: UnitPlanData | null;
    }>(
      req,
      (d): d is {
        basicInfo: TeacherBasicInfo;
        inspiration: TeachingInspiration;
        unitPlan: UnitPlanData | null;
      } =>
        isPlainObject(d) &&
        hasBasicInfoAndInspiration(d) &&
        (d.unitPlan === null || d.unitPlan === undefined || isUnitPlan(d.unitPlan))
    );

    const ai = getGeminiClient();
    const gradeShort = extractGradeShort(basicInfo.gradeBook);
    const volume = basicInfo.gradeBook.slice(3);
    const isTopic5AI = basicInfo.topic === '专题五';

    const unitContextText = unitPlan
      ? `【已生成的单元整体规划上下文（必须与之高度逻辑自洽）】
- 单元课标依据：${unitPlan.curriculumAlignment}
- 单元目标与课时目标映射：${JSON.stringify(unitPlan.goalMappingTable)}
- 单元创新点：${JSON.stringify(unitPlan.innovations)}`
      : '';

    const prompt = `你是一名精通中国《义务教育信息科技课程标准（2022年版）》的教研专家，正在为一线初中教师生成“新课程背景下教学创新案例征集——信息科技学科”的《课时教学设计》（模板 2，12 项核心要素完备）。

【基础背景】
- 教师：${basicInfo.teacherName || '一线教师'}，单位：${basicInfo.province}${basicInfo.city} ${basicInfo.schoolName}
- 教材与年级：${basicInfo.textbookVersion} ${basicInfo.gradeBook}
- 所属专题：${basicInfo.topic} ${isTopic5AI ? '【特别注意：已选专题五，必须严格执行AI伦理与合规红线联动要求！】' : ''}
- 单元名称：${inspiration.unitName}
- 本课课时名称：${inspiration.lessonName}
- 案例名称：${inspiration.caseTitle}
- 软硬件环境：${inspiration.hardwareEnv}
- 核心教学构想：${inspiration.coreIdea}
- 真实学情与试讲观察：${inspiration.studentObservation}

${unitContextText}

【12项核心要素与硬性质量规范】
0. documentTitle 严格采用格式：${basicInfo.textbookVersion}${gradeShort}信息科技${volume}${inspiration.lessonName}教学设计
   totalDurationMinutes 固定为 45（常规初中一课时 45 分钟）。
1. 一、对应课标要求（section1Curriculum）：精确对应2022版课标第四学段内容要求与学业质量标准。
2. 二、教材分析（section2TextbookAnalysis）：分 5 个字段详述：unitPosition（在单元中的位置）、competencyValue（核心素养培育价值）、progression（前后课时关联与知识迁移）、techImplementation（本课技术实现路径与低门槛适配）、aiComplianceNote（若涉及AI工具或本专题为专题五，说明数据隐私、合规使用与算法局限性说明；非AI课程可写“本课主要涉及常规信息系统/实验工具，严守校园网络安全与数据规范”）。
3. 三、学情分析（section3StudentAnalysis）：必须完整包含 7 个维度：learningExperience（学习经验）、knowledgeReserve（知识储备）、abilityLevel（能力水平）、thinkingStyle（思维特点）、interestNeeds（兴趣需求）、developmentPath（最近发展区与进阶路径）、difficultiesAndStrategies（学习困难预判与针对性应对策略）。须充分融入教师填写的真实试讲观察！
4. 四、教学目标（section4Objectives）：分 4 大核心素养逐条表述，每条必须以“在本课学习结束时，学生能够……”开头：informationAwareness、computationalThinking、digitalLearningAndInnovation、informationSocialResponsibility。
5. 五、教学重难点（section5KeyDifficulties）：明确 keyPoints（教学重点）与 difficultPoints（教学难点）。
6. 六、教学创新点（section6Innovations）：列出 2～3 条核心教学创新点，说明创新举措及对学生高阶思维/素养提升的作用。
7. 七、教学过程（section7TeachingProcess）：
   - rows：设计 5～6 个逻辑连贯的教学环节（如：情境导入与任务拆解 -> 原理探究与方案设计 -> 动手实践与代码/硬件实现 -> 分组调试与阈值/参数优化 -> 作品展评与总结迁移）。
   - 【硬性时间分配红线】：全课 45 分钟，其中标记为 isHandsOn: true 的学生动手实践、实验操作、编写调试优化环节，durationMinutes 之和 **必须 ≥ 23 分钟（即占总课时 ≥ 50%）**！且必须完整体现“设计—实现—调试—优化”工程闭环，严禁碎片化技术演示！
   - 每行必须包含：
     * phaseName（环节名称，如“环节三：自主探究与原型实现”）
     * durationMinutes（整数分钟，总和必须严格等于 45）
     * isHandsOn（布尔值，学生动手实验/编码/调试/优化填 true，教师讲授导入/纯展示填 false）
     * teachingGoal（本环节对应达成的目标）
     * teacherSpeech（详细的教师课堂引导话语，真实自然有感染力）
     * teacherQuestions（教师提出的启发式核心问题）
     * expectedStudentAnswers（预设的学生回答及可能出现的典型错误/迷思）
     * studentActivity（学生具体动手做什么、怎么协作、产出什么）
     * evaluation（本环节的即时效果评价方式与观测点）
   - designIntent：在教学过程表格下方附带详细的整体《设计意图》（180-250字），具体说明上述环节如何一步步达成教学目标并保障 ≥50% 动手时间。
8. 八、学习评价设计（section8Evaluation）：
   - overview：说明诊断性、过程性、表现性、激励性评价与“教—学—评”一致性设计。
   - rubricTable：3～4 个维度的可操作课堂评价量表（dimension、weight、levelExcellent、levelGood、levelNeedsWork）。
9. 九、板书设计（section9Blackboard）：
   - textLayout：结构化文字板书呈现。
   - diagram：生成用于渲染「课时板书思维路径图」的 JSON：mainTitle（板书主标题）、drivingQuestion（核心驱动问题）、columns（3～4个递进阶段柱状节点，每列含 stageTitle 和 2-4 条简练 nodes）、coreTakeaway（底部的核心素养/方法凝练金句）。
10. 十、特色学习资源分析、技术手段应用（section10Resources）：
   - physicalEnvironment（3-4条物理环境：实验器材、多媒体、智能终端等）
   - virtualEnvironment（3-4条虚拟环境：数字资源、软件工具、在线学习平台等）
11. 十一、教学反思（section11Reflection）：
   - generalReflection（基于学习者分析与目标达成度的对比反思）
   - improvementPlan（后续迭代改进设想）
   - ${
     isTopic5AI
       ? `【专题五强制红线要求】以下三个字段必须写出详实、深刻、可验证的内容（每项 100-160 字，严禁空洞敷衍）：
     * aiEthicsRiskPoints：①涉及的人工智能技术潜在伦理风险点（如数据偏见、隐私泄露、过度依赖AI结论、算法黑箱误判风险等）；
     * aiGuidanceAndCompliance：②采取的教育引导措施与合规保障措施（如本地化脱敏数据集、人工二次核验规则、数据最小化与未成年人保护合规机制等）；
     * aiLiteracyObservation：③对学生人工智能素养培育的具体成效观察（课堂真实表现、学生对AI局限性的质疑与批判性思考实例等）。`
       : `虽然本课非专题五，但也请简要填写 aiEthicsRiskPoints、aiGuidanceAndCompliance、aiLiteracyObservation（或填写“本课非人工智能专题，常规教学中已同步渗透数字安全与负责任技术使用引导”及简短说明）。`
   }
12. 十二、作业设计（section12Homework）：
   - overallIntent（整体作业设计意图）
   - assessmentIdea（达标检测思路）
   - keyAbilityFocus（关键能力考查思考）
   - difficultyAndNotes（难度等级说明与居家/机房操作安全注意事项）
   - mandatoryTasks（2 条明确标记为必做的分层基础/巩固任务）
   - optionalTasks（2 条明确标记为选做的拓展/跨学科探究任务）`;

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
              'documentTitle',
              'totalDurationMinutes',
              'chapterInfo',
              'section1Curriculum',
              'section2TextbookAnalysis',
              'section3StudentAnalysis',
              'section4Objectives',
              'section5KeyDifficulties',
              'section6Innovations',
              'section7TeachingProcess',
              'section8Evaluation',
              'section9Blackboard',
              'section10Resources',
              'section11Reflection',
              'section12Homework',
            ],
          },
        },
      });
      return parseAiJson(response.text, isLessonDesign, '《课时教学设计》');
    });
    return NextResponse.json(data);
  } catch (error) {
    const { message, status } = extractApiErrorMessage(error);
    return NextResponse.json({ error: message }, { status });
  }
}
