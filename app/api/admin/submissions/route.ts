import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { listSubmissions } from '@/lib/submissions-store';

/** 后台获取所有前台提交的案例记录（支持按状态筛选与关键词搜索）。 */
export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: '未登录。' }, { status: 401 });
  }

  const all = listSubmissions();
  const statusFilter = req.nextUrl.searchParams.get('status')?.trim() || '';
  const query = req.nextUrl.searchParams.get('q')?.trim().toLowerCase() || '';

  const counts = {
    total: all.length,
    pending: all.filter((r) => r.status === '待审核').length,
    approved: all.filter((r) => r.status === '初审通过').length,
    needsRevision: all.filter((r) => r.status === '需修改').length,
    archived: all.filter((r) => r.status === '已归档').length,
  };

  const filtered = all.filter((item) => {
    if (statusFilter && statusFilter !== '全部' && item.status !== statusFilter) {
      return false;
    }
    if (!query) return true;
    return (
      item.id.toLowerCase().includes(query) ||
      item.teacherName.toLowerCase().includes(query) ||
      item.schoolName.toLowerCase().includes(query) ||
      item.caseTitle.toLowerCase().includes(query) ||
      item.topic.toLowerCase().includes(query)
    );
  });

  return NextResponse.json({
    records: filtered,
    counts,
  });
}
