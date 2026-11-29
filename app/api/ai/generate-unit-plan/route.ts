import { NextRequest, NextResponse } from 'next/server';
import { Type, ThinkingLevel } from '@google/genai';
import { GEMINI_MODEL, getGeminiClient, withRetry, extractApiErrorMessage, parseAiJson, readJsonBody } from '@/lib/gemini';
import { isUnitPlan, hasBasicInfoAndInspiration } from '@/lib/ai-validate';
import { TeacherBasicInfo, TeachingInspiration, extractGradeShort } from '@/types/case-study';

export const maxDuration = 180;

export async function POST(req: NextRequest) {
  try {
    const { basicInfo, inspiration } = await readJsonBody<{
      basicInfo: TeacherBasicInfo;
      inspiration: TeachingInspiration;
    }>(req, (d): d is { basicInfo: TeacherBasicInfo; inspiration: TeachingInspiration } =>
      hasBasicInfoAndInspiration(d)
    );

    const ai = getGeminiClient();
    const gradeShort = extractGradeShort(basicInfo.gradeBook);
    const volume = basicInfo.gradeBook.slice(3); // 上册 / 下册 / 全一册

    const prompt = `你是一名精通中国《义务教育信息科技课程标准（2022年版）》的权威课程专家，正在指导一线初中信息科技教师撰写教育部课程教材研究所与北师大出版社“新课程背景下教学创新案例征集（第一批）——信息科技学科”的《单元整体规划》（模板 1）。

【输入背景】
- 教师单位：${basicInfo.province}${basicInfo.city} ${basicInfo.schoolName}（请注意贴合一线学校真实教学条件）
- 教材与年级：${basicInfo.textbookVersion} ${basicInfo.gradeBook}
- 所属专题：${basicInfo.topic}
- 单元名称：${inspiration.unitName}
- 精选重点课时：${inspiration.lessonName}
- 案例名称：${inspiration.caseTitle}
- 软硬件环境：${inspiration.hardwareEnv}
- 核心教学构想：${inspiration.coreIdea}
- 学情观察：${inspiration.studentObservation}

【严格撰写规范】
1. documentTitle 严格采用格式：${basicInfo.textbookVersion}${gradeShort}信息科技${volume}${inspiration.unitName}单元整体规划
2. 一、单元内容分析：
   - curriculumAlignment：深入梳理本单元与《义务教育信息科技课程标准（2022年版）》对应学段（第四学段7-9年级）内容要求、学业要求及大概念/核心逻辑的对应关系（250-380字）。
   - textbookAnalysisTable：必须生成 3～5 课时的结构化 4 列分析数据（包含教师选定的 ${inspiration.lessonName}），每行包含：
     * lessonTitle（课时/题目，如“第1课 ……”，明确标注哪一课为核心精选课时）
     * mainContent（主要教学内容与活动载体）
     * curriculumStandard（对应的2022版课标具体内容要求条款）
     * coreCompetencies（落实的四大核心素养：信息意识、计算思维、数字化学习与创新、信息社会责任的具体表现）
3. 二、单元内容结构：
   - structureSummary：文字阐明单元内各课时“大概念统领—递进建构—实践迁移”的结构逻辑（150-220字）。
   - structureDiagram：生成用于渲染「单元内容结构图」的 JSON 数据：
     * centerTitle（单元中心大概念/项目主线）
     * coreConcept（核心逻辑主线一句话）
     * branches：3～5 个课时分支，对应 textbookAnalysisTable 的课时，每支包含 lessonTag（如第1课）、title（精炼标题8字内）、keyPoints（2-3个核心知识点，每条10字内）、competencyTag（主导素养标签）
     * progressionNote（底部进阶关系说明）
4. 三、单元教学目标与课时教学目标：
   - goalMappingTable：生成 3～5 行（与上述课时一一对应），包含：
     * unitGoal（指向的单元总体教学目标，体现结构化重组后的上位目标）
     * lessonContent（课时名称及核心任务内容）
     * lessonGoal（具体可测的课时教学目标，必须用行为动词表述）
5. 四、单元教学设计创新点：
   - innovations：紧扣复审标准“创新导向（25分）”，提炼 2 个扎实可落地的创新点（切忌空泛口号），每条写清：
     * title（创新点标题）
     * whatsNew（“新”在哪里——如教材内容重组方式、实验/开源工具低成本替代、真实乡土情境嵌入等）
     * painPointSolved（解决了传统课堂中的哪些真实教学痛点）`;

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
                  required: [
                    'lessonTitle',
                    'mainContent',
                    'curriculumStandard',
                    'coreCompetencies',
                  ],
                },
              },
              structureSummary: { type: Type.STRING },
              structureDiagram: {
                type: Type.OBJECT,
                properties: {
                  centerTitle: { type: Type.STRING },
                  coreConcept: { type: Type.STRING },
                  branches: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        lessonTag: { type: Type.STRING },
                        title: { type: Type.STRING },
                        keyPoints: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        competencyTag: { type: Type.STRING },
                      },
                      required: ['lessonTag', 'title', 'keyPoints', 'competencyTag'],
                    },
                  },
                  progressionNote: { type: Type.STRING },
                },
                required: ['centerTitle', 'coreConcept', 'branches', 'progressionNote'],
              },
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
              'documentTitle',
              'curriculumAlignment',
              'textbookAnalysisTable',
              'structureSummary',
              'structureDiagram',
              'goalMappingTable',
              'innovations',
            ],
          },
        },
      });
      return parseAiJson(response.text, isUnitPlan, '《单元整体规划》');
    });
    return NextResponse.json(data);
  } catch (error) {
    const { message, status } = extractApiErrorMessage(error);
    return NextResponse.json({ error: message }, { status });
  }
}
