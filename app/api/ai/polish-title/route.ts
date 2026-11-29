import { NextRequest, NextResponse } from 'next/server';
import { Type, ThinkingLevel } from '@google/genai';
import { GEMINI_MODEL, getGeminiClient, withRetry, extractApiErrorMessage, parseAiJson, readJsonBody, RequestError } from '@/lib/gemini';
import { isPlainObject, hasBasicInfoAndInspiration } from '@/lib/ai-validate';
import { TeacherBasicInfo, TeachingInspiration } from '@/types/case-study';

export async function POST(req: NextRequest) {
  try {
    const { mode, basicInfo, inspiration } = await readJsonBody<{
      mode: string;
      basicInfo: TeacherBasicInfo;
      inspiration: TeachingInspiration;
    }>(
      req,
      (d): d is { mode: string; basicInfo: TeacherBasicInfo; inspiration: TeachingInspiration } =>
        isPlainObject(d) &&
        typeof d.mode === 'string' &&
        hasBasicInfoAndInspiration(d)
    );
    if (mode !== 'polish-title' && mode !== 'expand-idea') {
      throw new RequestError(`不支持的操作类型：${mode}`, 400);
    }
    const ai = getGeminiClient();

    if (mode === 'polish-title') {
      const prompt = `你是一名精通中国《义务教育信息科技课程标准（2022年版）》与全国教学创新案例评选的初中信息科技教研专家。
请根据以下信息，为教师润色出 4 个兼具“学术规范性、真实情境感与创新亮眼度”的参赛案例名称（严格符合“新课程背景下教学创新案例征集——信息科技学科”标准）：
- 年级与教材：${basicInfo.textbookVersion} ${basicInfo.gradeBook}
- 所属专题：${basicInfo.topic}
- 单元与课时：${inspiration.unitName} / ${inspiration.lessonName}
- 教师当前拟定标题：${inspiration.caseTitle || '（尚未拟定）'}
- 核心教学构想：${inspiration.coreIdea || '围绕教材内容开展项目探究'}

要求：
1. 每个标题控制在 14～28 个汉字之间，避免空洞口号。
2. 体现真实生活/乡土情境、学科核心方法或素养导向（如“基于……的……设计与实践”“真实情境下……探究”等）。
3. 给出简短推荐理由（15字以内）。`;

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
                suggestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                    required: ['title', 'reason'],
                  },
                },
              },
              required: ['suggestions'],
            },
          },
        });
        return parseAiJson(
          response.text,
          (d): d is { suggestions: { title: string; reason: string }[] } =>
            isPlainObject(d) && Array.isArray(d.suggestions),
          '推荐标题'
        );
      });
      return NextResponse.json(data);
    }

    // mode === 'expand-idea'
    const prompt = `你是一名深耕一线、熟悉农村及乡镇中学机房条件的初中信息科技教研员。
请根据教师提供的简短信息，帮其扩写完善「核心教学构想」和「真实试讲观察与学生情况」，要求接地气、可落地、不空谈高大上昂贵设备，完全贴合学校现有条件：
- 学校与地区：${basicInfo.province}${basicInfo.city} ${basicInfo.schoolName}
- 年级教材：${basicInfo.textbookVersion} ${basicInfo.gradeBook}
- 所属专题：${basicInfo.topic}
- 单元与课时：${inspiration.unitName} - ${inspiration.lessonName}
- 软硬件条件：${inspiration.hardwareEnv}
- 教师原始构想：${inspiration.coreIdea || '希望结合学生身边真实生活问题开展动手探究'}
- 教师原始学情观察：${inspiration.studentObservation || '学生有基础操作经验，但对底层原理和工程调试容易卡壳'}

要求：
1. expandedCoreIdea：140～220字，清晰点明痛点情境、核心任务链、工程实践闭环（设计—实现—调试—优化）以及素养落点。
2. expandedStudentObservation：110～170字，包含学生已知基础、认知迷思/常见卡点、试讲真实反馈亮点。`;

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
              expandedCoreIdea: { type: Type.STRING },
              expandedStudentObservation: { type: Type.STRING },
            },
            required: ['expandedCoreIdea', 'expandedStudentObservation'],
          },
        },
      });
      return parseAiJson(
        response.text,
        (d): d is { expandedCoreIdea: string; expandedStudentObservation: string } =>
          isPlainObject(d) &&
          typeof d.expandedCoreIdea === 'string' &&
          typeof d.expandedStudentObservation === 'string',
        '构想与学情扩写'
      );
    });
    return NextResponse.json(data);
  } catch (error) {
    const { message, status } = extractApiErrorMessage(error);
    return NextResponse.json({ error: message }, { status });
  }
}
