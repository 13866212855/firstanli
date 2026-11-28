import { NextRequest, NextResponse } from 'next/server';
import { Type, ThinkingLevel } from '@google/genai';
import { GEMINI_MODEL, getGeminiClient, withRetry, extractApiErrorMessage } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    const { sectionName, currentContent, instruction, contextSummary } = (await req.json()) as {
      sectionName: string;
      currentContent: string;
      instruction: string;
      contextSummary: string;
    };

    const ai = getGeminiClient();

    const prompt = `你是一名精通中国《义务教育信息科技课程标准（2022年版）》的初中信息科技教研专家。
教师正在对参赛教学创新案例的某一个局部章节进行精修，请根据教师的修改指令，对当前内容进行局部重写优化，保留核心信息并使其更加专业、落地、贴合新课标。

【上下文摘要】
${contextSummary}

【正在修改的模块】
${sectionName}

【当前内容】
${currentContent}

【教师修改要求】
${instruction || '润色语言，使其更符合2022版信息科技课标术语规范，突出学生主体实践与素养导向。'}

要求：直接输出重写后的高质量正文（纯文本，分条清晰，不要输出多余的寒暄语或Markdown代码块包装）。`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              rewrittenText: { type: Type.STRING },
            },
            required: ['rewrittenText'],
          },
        },
      })
    );

    const data = JSON.parse((response.text ?? '{}').trim());
    return NextResponse.json(data);
  } catch (error) {
    const { message, status } = extractApiErrorMessage(error);
    return NextResponse.json({ error: message }, { status });
  }
}
