'use client';

import React from 'react';
import { FileDown, Printer, Stamp, Loader2 } from 'lucide-react';
import { TeacherBasicInfo, TeachingInspiration } from '@/types/case-study';
import { exportBasicInfoDocx } from '@/lib/export-docx';
import { useExportAction } from '@/hooks/use-export-action';
import ExportErrorBanner from '@/components/ExportErrorBanner';

interface Props {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  onOpenPrint: () => void;
}

export default function Tab1BasicInfoTable({ basicInfo, inspiration, onOpenPrint }: Props) {
  const exportAction = useExportAction();

  return (
    <div className="space-y-5">
      {exportAction.error && (
        <ExportErrorBanner message={exportAction.error} onClose={exportAction.clearError} />
      )}
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">《申报案例基本信息表》预览</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            打印后请交由学校审核意识形态导向、原创性与著作权并加盖单位公章，再扫描为 PDF 上传。
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={exportAction.busy}
            onClick={() => exportAction.run(() => exportBasicInfoDocx(basicInfo, inspiration))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {exportAction.busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileDown className="w-4 h-4 text-sky-600" />
            )}
            导出 Word (.docx)
          </button>
          <button
            type="button"
            onClick={onOpenPrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            A4 排版预览 & 导出 PDF
          </button>
        </div>
      </div>

      {/* Official Table Preview */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 overflow-x-auto">
        <div className="max-w-3xl mx-auto">
          <p className="text-center text-xs text-slate-500 mb-1">
            新课程背景下教学创新案例征集（第一批）——信息科技学科
          </p>
          <h4 className="text-center text-lg font-bold text-slate-900 mb-5">
            申报案例基本信息表
          </h4>

          <table className="w-full border-collapse border border-slate-400 text-sm">
            <tbody>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800 w-1/4">
                  教师姓名
                </th>
                <td className="border border-slate-300 p-3 text-slate-900 w-1/4">
                  {basicInfo.teacherName || (
                    <span className="text-amber-600">（请在第1步填写教师姓名）</span>
                  )}
                </td>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800 w-1/5">
                  所在地区
                </th>
                <td className="border border-slate-300 p-3 text-slate-900">
                  {basicInfo.province} {basicInfo.city}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  工作单位
                </th>
                <td className="border border-slate-300 p-3 text-slate-900" colSpan={3}>
                  {basicInfo.schoolName}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  职称/职务
                </th>
                <td className="border border-slate-300 p-3 text-slate-900">{basicInfo.jobTitle}</td>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  联系电话
                </th>
                <td className="border border-slate-300 p-3 text-slate-900 font-mono-nums">
                  {basicInfo.phone || '—'}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  电子邮箱
                </th>
                <td className="border border-slate-300 p-3 text-slate-900">
                  {basicInfo.email || '—'}
                </td>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  邮政编码
                </th>
                <td className="border border-slate-300 p-3 text-slate-900 font-mono-nums">
                  {basicInfo.postalCode || '—'}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  联系地址
                </th>
                <td className="border border-slate-300 p-3 text-slate-900" colSpan={3}>
                  {basicInfo.address || '—'}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  学段与教材
                </th>
                <td className="border border-slate-300 p-3 text-slate-900" colSpan={3}>
                  {basicInfo.stage} · 信息科技 · {basicInfo.textbookVersion} {basicInfo.gradeBook}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  案例名称
                </th>
                <td className="border border-slate-300 p-3 font-semibold text-slate-900" colSpan={3}>
                  {inspiration.caseTitle}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  所属专题
                </th>
                <td className="border border-slate-300 p-3 text-slate-900" colSpan={3}>
                  {basicInfo.topic}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  发表或参加其他遴选活动情况
                </th>
                <td className="border border-slate-300 p-3 text-slate-900" colSpan={3}>
                  {basicInfo.hasPublishedBefore === '是'
                    ? `☑ 是（${basicInfo.publishedDetail || '未填写名称'}）   □ 否`
                    : '□ 是   ☑ 否'}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800">
                  其他参与教师及工作单位
                </th>
                <td className="border border-slate-300 p-3 text-slate-700" colSpan={3}>
                  {basicInfo.coTeachers || '无（单人独立申报；如多人合作仅由一人提交）'}
                </td>
              </tr>
              <tr>
                <th className="border border-slate-300 bg-slate-50 p-3 text-center font-semibold text-slate-800 align-middle">
                  学校意见
                </th>
                <td className="border border-slate-300 p-4 text-slate-800" colSpan={3}>
                  <p className="leading-relaxed mb-6 indent-7">
                    经学校审核，该教学创新案例意识形态导向正确，政治立场坚定，严格遵循国家教育方针；内容源于本校真实教育教学实践，确系作者原创，著作权归属明确且不存在学术不端或侵权问题。同意推荐报送参加“新课程背景下教学创新案例征集（第一批）——信息科技学科”遴选活动。
                  </p>
                  <div className="flex flex-col items-end gap-2 text-sm text-slate-700 pr-2">
                    <div className="flex items-center gap-2 text-xs text-sky-700">
                      <Stamp className="w-3.5 h-3.5" />
                      <span>打印后请加盖学校公章并填写日期</span>
                    </div>
                    <p>学校审核人签字：__________________</p>
                    <p>单位公章（加盖公章）：                </p>
                    <p>        年      月      日</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
