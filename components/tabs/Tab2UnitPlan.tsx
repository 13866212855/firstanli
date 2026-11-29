'use client';

import React from 'react';
import { FileDown, Printer, ImageDown, RefreshCw, Loader2 } from 'lucide-react';
import {
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  buildOfficialFilenames,
} from '@/types/case-study';
import UnitStructureDiagram from '@/components/diagrams/UnitStructureDiagram';
import AiRewriteButton from '@/components/AiRewriteButton';
import ExportErrorBanner from '@/components/ExportErrorBanner';
import { useExportAction } from '@/hooks/use-export-action';
import { exportUnitPlanDocx } from '@/lib/export-docx';
import { downloadUnitDiagramJpg } from '@/lib/diagram-export';

interface Props {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  data: UnitPlanData | null;
  onChange: (updated: UnitPlanData) => void;
  onRegenerate: () => void;
  isGenerating: boolean;
  onOpenPrint: () => void;
}

export default function Tab2UnitPlan({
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
        <p className="text-base font-semibold text-slate-900">尚未生成《单元整体规划》</p>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          点击下方按钮，AI 将严格对齐《义务教育信息科技课程标准（2022年版）》及官方模板1为您生成结构化单元规划与结构图。
        </p>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
        >
          {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          立即生成《单元整体规划》
        </button>
      </div>
    );
  }

  const contextSummary = `${basicInfo.textbookVersion} ${basicInfo.gradeBook} ${inspiration.unitName} - ${inspiration.caseTitle}`;
  const filenames = buildOfficialFilenames(basicInfo, inspiration);

  const updateAnalysisRow = (
    idx: number,
    field: 'lessonTitle' | 'mainContent' | 'curriculumStandard' | 'coreCompetencies',
    val: string
  ) => {
    const next = [...data.textbookAnalysisTable];
    next[idx] = { ...next[idx], [field]: val };
    onChange({ ...data, textbookAnalysisTable: next });
  };

  const updateGoalRow = (
    idx: number,
    field: 'unitGoal' | 'lessonContent' | 'lessonGoal',
    val: string
  ) => {
    const next = [...data.goalMappingTable];
    next[idx] = { ...next[idx], [field]: val };
    onChange({ ...data, goalMappingTable: next });
  };

  return (
    <div className="space-y-6">
      {exportAction.error && (
        <ExportErrorBanner message={exportAction.error} onClose={exportAction.clearError} />
      )}
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900 truncate">
            《单元整体规划》在线精修（对齐模板 1）
          </h3>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            文件名：{filenames.unitPlanDocx} · 支持直接编辑表格内容及一键导出嵌入高清结构图的 Word/PDF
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
            onClick={() => exportAction.run(() => exportUnitPlanDocx(basicInfo, inspiration, data))}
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

      {/* Document Title */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">文档主标题</label>
          <input
            type="text"
            value={data.documentTitle}
            onChange={(e) => onChange({ ...data, documentTitle: e.target.value })}
            className="w-full px-3.5 py-2 text-lg font-semibold text-slate-900 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-sky-600"
          />
        </div>

        {/* Section 1 */}
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <h4 className="text-base font-semibold text-sky-900">一、单元内容分析</h4>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-sm font-medium text-slate-800">1. 对应课标要求</label>
              <AiRewriteButton
                sectionName="单元对应课标要求"
                currentContent={data.curriculumAlignment}
                contextSummary={contextSummary}
                onApply={(rewrittenText) =>
                  onChange({ ...data, curriculumAlignment: rewrittenText })
                }
              />
            </div>
            <textarea
              rows={5}
              value={data.curriculumAlignment}
              onChange={(e) => onChange({ ...data, curriculumAlignment: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 mb-2">
              2. 教材呈现内容分析（4 列表格）
            </label>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-800 border-b border-slate-200">
                    <th className="p-2.5 text-left font-semibold w-[18%] border-r border-slate-200">
                      课时/题目
                    </th>
                    <th className="p-2.5 text-left font-semibold w-[26%] border-r border-slate-200">
                      主要内容
                    </th>
                    <th className="p-2.5 text-left font-semibold w-[30%] border-r border-slate-200">
                      对应的课标内容要求
                    </th>
                    <th className="p-2.5 text-left font-semibold w-[26%]">落实的核心素养</th>
                  </tr>
                </thead>
                <tbody>
                  {data.textbookAnalysisTable.map((row, idx) => (
                    <tr key={idx} className="border-b border-slate-200 last:border-b-0">
                      <td className="p-2 align-top border-r border-slate-200">
                        <textarea
                          rows={4}
                          value={row.lessonTitle}
                          onChange={(e) => updateAnalysisRow(idx, 'lessonTitle', e.target.value)}
                          className="w-full p-1.5 text-xs font-medium text-slate-900 rounded border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none resize-none"
                        />
                      </td>
                      <td className="p-2 align-top border-r border-slate-200">
                        <textarea
                          rows={4}
                          value={row.mainContent}
                          onChange={(e) => updateAnalysisRow(idx, 'mainContent', e.target.value)}
                          className="w-full p-1.5 text-xs text-slate-700 rounded border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none resize-none"
                        />
                      </td>
                      <td className="p-2 align-top border-r border-slate-200">
                        <textarea
                          rows={4}
                          value={row.curriculumStandard}
                          onChange={(e) =>
                            updateAnalysisRow(idx, 'curriculumStandard', e.target.value)
                          }
                          className="w-full p-1.5 text-xs text-slate-700 rounded border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none resize-none"
                        />
                      </td>
                      <td className="p-2 align-top">
                        <textarea
                          rows={4}
                          value={row.coreCompetencies}
                          onChange={(e) =>
                            updateAnalysisRow(idx, 'coreCompetencies', e.target.value)
                          }
                          className="w-full p-1.5 text-xs text-slate-700 rounded border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none resize-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Section 2: Structure & 300dpi JPG Diagram */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-semibold text-sky-900">二、单元内容结构</h4>
            <button
              type="button"
              disabled={exportAction.busy}
              onClick={() =>
                exportAction.run(() =>
                  downloadUnitDiagramJpg(data.structureDiagram, filenames.unitDiagramJpg)
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 text-xs font-medium hover:bg-sky-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exportAction.busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageDown className="w-4 h-4" />}
              导出高清 JPG（≥300dpi等效）
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-medium text-slate-600">单元内容结构文字说明</label>
              <AiRewriteButton
                sectionName="单元内容结构文字说明"
                currentContent={data.structureSummary}
                contextSummary={contextSummary}
                onApply={(rewrittenText) =>
                  onChange({ ...data, structureSummary: rewrittenText })
                }
              />
            </div>
            <textarea
              rows={3}
              value={data.structureSummary}
              onChange={(e) => onChange({ ...data, structureSummary: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
            />
          </div>

          <UnitStructureDiagram data={data.structureDiagram} />
        </div>

        {/* Section 3: 3-Col Goals Mapping */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h4 className="text-base font-semibold text-sky-900">
            三、单元教学目标与课时教学目标（3 列表格）
          </h4>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-800 border-b border-slate-200">
                  <th className="p-2.5 text-left font-semibold w-[32%] border-r border-slate-200">
                    单元教学目标
                  </th>
                  <th className="p-2.5 text-left font-semibold w-[30%] border-r border-slate-200">
                    课时内容
                  </th>
                  <th className="p-2.5 text-left font-semibold w-[38%]">课时教学目标</th>
                </tr>
              </thead>
              <tbody>
                {data.goalMappingTable.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-200 last:border-b-0">
                    <td className="p-2 align-top border-r border-slate-200">
                      <textarea
                        rows={4}
                        value={row.unitGoal}
                        onChange={(e) => updateGoalRow(idx, 'unitGoal', e.target.value)}
                        className="w-full p-1.5 text-xs text-slate-800 rounded border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none resize-none"
                      />
                    </td>
                    <td className="p-2 align-top border-r border-slate-200">
                      <textarea
                        rows={4}
                        value={row.lessonContent}
                        onChange={(e) => updateGoalRow(idx, 'lessonContent', e.target.value)}
                        className="w-full p-1.5 text-xs text-slate-700 rounded border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none resize-none"
                      />
                    </td>
                    <td className="p-2 align-top">
                      <textarea
                        rows={4}
                        value={row.lessonGoal}
                        onChange={(e) => updateGoalRow(idx, 'lessonGoal', e.target.value)}
                        className="w-full p-1.5 text-xs text-slate-700 rounded border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none resize-none"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 4: Innovations */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <h4 className="text-base font-semibold text-sky-900">四、单元教学设计创新点</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.innovations.map((inn, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    创新点 {idx + 1} 标题
                  </label>
                  <input
                    type="text"
                    value={inn.title}
                    onChange={(e) => {
                      const next = [...data.innovations];
                      next[idx] = { ...next[idx], title: e.target.value };
                      onChange({ ...data, innovations: next });
                    }}
                    className="w-full px-3 py-1.5 text-sm font-semibold text-slate-900 rounded-md border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-sky-800 mb-1">
                    “新”在哪里
                  </label>
                  <textarea
                    rows={3}
                    value={inn.whatsNew}
                    onChange={(e) => {
                      const next = [...data.innovations];
                      next[idx] = { ...next[idx], whatsNew: e.target.value };
                      onChange({ ...data, innovations: next });
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-700 leading-relaxed rounded-md border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-teal-800 mb-1">
                    解决了哪些教学痛点
                  </label>
                  <textarea
                    rows={3}
                    value={inn.painPointSolved}
                    onChange={(e) => {
                      const next = [...data.innovations];
                      next[idx] = { ...next[idx], painPointSolved: e.target.value };
                      onChange({ ...data, innovations: next });
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-700 leading-relaxed rounded-md border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
