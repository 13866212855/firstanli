import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest, verifySameOrigin } from '@/lib/admin-auth';
import {
  SUBMISSION_STATUSES,
  SubmissionStatus,
  deleteSubmission,
  updateSubmissionStatus,
} from '@/lib/submissions-store';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: '未登录。' }, { status: 401 });
  }
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: '非法跨站请求。' }, { status: 403 });
  }

  const { id } = await context.params;
  if (!id || typeof id !== 'string') {
    return NextResponse.json({ error: '缺少记录编号。' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: '请求内容不是有效的 JSON。' }, { status: 400 });
  }

  const input = body as { status?: unknown; adminNote?: unknown } | null;
  if (!input || typeof input !== 'object') {
    return NextResponse.json({ error: '请求格式不正确。' }, { status: 400 });
  }

  let nextStatus: SubmissionStatus | undefined;
  if (input.status !== undefined) {
    if (
      typeof input.status !== 'string' ||
      !(SUBMISSION_STATUSES as readonly string[]).includes(input.status)
    ) {
      return NextResponse.json({ error: '不支持的处理状态值。' }, { status: 400 });
    }
    nextStatus = input.status as SubmissionStatus;
  }

  const adminNote =
    typeof input.adminNote === 'string' ? input.adminNote.slice(0, 2000) : undefined;

  const updated = updateSubmissionStatus(id, { status: nextStatus, adminNote });
  if (!updated) {
    return NextResponse.json({ error: '未找到对应的申报记录。' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, record: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: '未登录。' }, { status: 401 });
  }
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: '非法跨站请求。' }, { status: 403 });
  }

  const { id } = await context.params;
  if (!id || typeof id !== 'string') {
    return NextResponse.json({ error: '缺少记录编号。' }, { status: 400 });
  }

  const removed = deleteSubmission(id);
  if (!removed) {
    return NextResponse.json({ error: '未找到对应的申报记录。' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
