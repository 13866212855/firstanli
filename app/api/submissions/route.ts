import { NextRequest, NextResponse } from 'next/server';
import { createSubmission, CaseSubmissionSnapshot } from '@/lib/submissions-store';
import { hasBasicInfoAndInspiration, isPlainObject } from '@/lib/ai-validate';
import { readJsonBody, RequestError, extractApiErrorMessage } from '@/lib/gemini';

function isValidSnapshot(data: unknown): data is CaseSubmissionSnapshot {
  if (!hasBasicInfoAndInspiration(data)) return false;
  const obj = data as Record<string, unknown>;
  if (!isPlainObject(obj.basicInfo) || !isPlainObject(obj.inspiration)) return false;
  return (
    typeof obj.basicInfo.teacherName === 'string' &&
    obj.basicInfo.teacherName.trim().length > 0 &&
    typeof obj.basicInfo.schoolName === 'string' &&
    obj.basicInfo.schoolName.trim().length > 0 &&
    typeof obj.inspiration.caseTitle === 'string' &&
    obj.inspiration.caseTitle.trim().length > 0
  );
}

/** 前台提交教学创新案例申报记录，保存至服务端持久化存储，供 /admin 后台查看与处理。 */
export async function POST(req: NextRequest) {
  try {
    const body = await readJsonBody<CaseSubmissionSnapshot>(req, undefined, '案例申报数据');
    if (!isValidSnapshot(body)) {
      throw new RequestError('请先填写完整的「教师姓名」「工作单位」与「案例名称」后再提交。', 400);
    }

    const record = createSubmission({
      basicInfo: body.basicInfo,
      inspiration: body.inspiration,
      unitPlan: body.unitPlan ?? null,
      lessonDesign: body.lessonDesign ?? null,
      pptDeck: body.pptDeck ?? null,
      worksheet: body.worksheet ?? null,
      expertReview: body.expertReview ?? null,
    });

    return NextResponse.json(
      {
        ok: true,
        id: record.id,
        createdAt: record.createdAt,
        status: record.status,
      },
      { status: 201 }
    );
  } catch (error) {
    const { message, status } = extractApiErrorMessage(error);
    return NextResponse.json({ error: message }, { status });
  }
}
