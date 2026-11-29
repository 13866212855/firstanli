'use client';

import React from 'react';
import { FileDown, Printer, RefreshCw, Loader2 } from 'lucide-react';
import {
  TeacherBasicInfo,
  TeachingInspiration,
  WorksheetData,
  buildOfficialFilenames,
} from '@/types/case-study';
import { exportWorksheetDocx } from '@/lib/export-docx';
import ExportErrorBanner from '@/components/ExportErrorBanner';
import { useExportAction } from '@/hooks/use-export-action';

interface Props {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  data: WorksheetData | null;
  onChange: (updated: WorksheetData) => void;
  onRegenerate: () => void;
  isGenerating: boolean;
  onOpenPrint: () => void;
}

export default function Tab5Worksheet({
  basicInfo,
  inspiration,
  data,
  onChange,
  onRegenerate,
  isGenerating,
  onOpenPrint,
}: Props) {
  const exportAction = useExportAction();

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <p className="text-base font-semibold text-slate-900">尚未生成《学生课堂学习任务单》</p>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          点击下方按钮，AI 将生成可直接打印发放给初中生使用的 1-2 页课堂探究学案与互评记录表。
        </p>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
        >
          {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          生成 PPT 课件与学习任务单
        </button>
      </div>
    );
  }

  const filenames = buildOfficialFilenames(basicInfo, inspiration);

  return (
    <div className="space-y-6">
      {exportAction.error && (
        <ExportErrorBanner message={exportAction.error} onClose={exportAction.clearError} />
      )}
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900 truncate">
            《学生课堂学习任务单》（可选辅助材料）
          </h3>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            文件名：{filenames.worksheetDocx} · 含真实情境任务、探究调试记录表与自评互评量表
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            重新生成
          </button>
          <button
            type="button"
            disabled={exportAction.busy}
            onClick={() => exportAction.run(() => exportWorksheetDocx(basicInfo, inspiration, data))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {exportAction.busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4 text-sky-600" />}
            导出 Word (.docx)
          </button>
          <button
            type="button"
            onClick={onOpenPrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            A4 排版预览 & 导出 PDF
          </button>
        </div>
      </div>

      {/* Worksheet Editor */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">任务单标题</label>
            <input
              type="text"
              value={data.title}
              onChange={(e) => onChange({ ...data, title: e.target.value })}
              className="w-full px-3.5 py-2 text-base font-semibold text-slate-900 rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">学生信息栏格式</label>
            <input
              type="text"
              value={data.studentInfoLine}
              onChange={(e) => onChange({ ...data, studentInfoLine: e.target.value })}
              className="w-full px-3.5 py-2 text-xs text-slate-800 rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">真实情境任务导入</label>
          <textarea
            rows={2}
            value={data.scenarioContext}
            onChange={(e) => onChange({ ...data, scenarioContext: e.target.value })}
            className="w-full px-3.5 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
          />
        </div>

        {/* Task Steps */}
        <div className="space-y-4">
          {data.tasks.map((task, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">步骤编号</label>
                  <input
                    type="text"
                    value={task.stepNumber}
                    onChange={(e) => {
                      const next = [...data.tasks];
                      next[idx] = { ...next[idx], stepNumber: e.target.value };
                      onChange({ ...data, tasks: next });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-semibold text-sky-900 rounded border border-slate-200 bg-white"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">任务标题</label>
                  <input
                    type="text"
                    value={task.taskTitle}
                    onChange={(e) => {
                      const next = [...data.tasks];
                      next[idx] = { ...next[idx], taskTitle: e.target.value };
                      onChange({ ...data, tasks: next });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 rounded border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  探究步骤提示
                </label>
                <textarea
                  rows={2}
                  value={task.guidance}
                  onChange={(e) => {
                    const next = [...data.tasks];
                    next[idx] = { ...next[idx], guidance: e.target.value };
                    onChange({ ...data, tasks: next });
                  }}
                  className="w-full px-3 py-1.5 text-xs text-slate-800 rounded border border-slate-200 bg-white"
                />
              </div>

              <div>
                <p className="text-[11px] font-medium text-slate-600 mb-1.5">
                  学生实验/调试记录表格预览（{task.recordPrompt}）
                </p>
                <div className="overflow-x-auto border border-slate-300 rounded bg-white">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300">
                        {task.tableColumns.map((col, cIdx) => (
                          <th
                            key={cIdx}
                            className="p-2 text-center font-semibold text-slate-800 border-r border-slate-300 last:border-r-0"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: Math.max(task.emptyRowCount, 2) }).map((_, rIdx) => (
                        <tr key={rIdx} className="border-b border-slate-200 last:border-b-0">
                          {task.tableColumns.map((_, cIdx) => (
                            <td
                              key={cIdx}
                              className="p-3 border-r border-slate-200 last:border-r-0 text-slate-300 text-center"
                            >
                              （学生填写）
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Self & Peer Eval Table */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <h4 className="text-sm font-semibold text-slate-900">学生自评与同伴互评量表</h4>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-2.5 text-left font-semibold w-1/4 border-r border-slate-200">
                    评价项目
                  </th>
                  <th className="p-2.5 text-left font-semibold w-[37.5%] border-r border-slate-200">
                    学生自评
                  </th>
                  <th className="p-2.5 text-left font-semibold w-[37.5%]">同伴/小组互评</th>
                </tr>
              </thead>
              <tbody>
                {data.selfAndPeerEval.map((item, i) => (
                  <tr key={i} className="border-b border-slate-200 last:border-b-0">
                    <td className="p-2.5 font-medium text-slate-900 border-r border-slate-200">
                      {item.criterion}
                    </td>
                    <td className="p-2.5 text-slate-700 border-r border-slate-200">
                      □ {item.selfCheckPrompt}
                    </td>
                    <td className="p-2.5 text-slate-700">□ {item.peerCommentPrompt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reflection Question */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">课后微思考</label>
          <textarea
            rows={2}
            value={data.reflectionQuestion}
            onChange={(e) => onChange({ ...data, reflectionQuestion: e.target.value })}
            className="w-full px-3.5 py-2 text-xs text-slate-800 rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
          />
        </div>
      </div>
    </div>
  );
}
