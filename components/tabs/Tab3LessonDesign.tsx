'use client';

import React from 'react';
import {
  FileDown,
  Printer,
  ImageDown,
  RefreshCw,
  Loader2,
  Clock,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  LessonDesignData,
  TeacherBasicInfo,
  TeachingInspiration,
  buildOfficialFilenames,
} from '@/types/case-study';
import BlackboardDiagram from '@/components/diagrams/BlackboardDiagram';
import AiRewriteButton from '@/components/AiRewriteButton';
import ExportErrorBanner from '@/components/ExportErrorBanner';
import { useExportAction } from '@/hooks/use-export-action';
import { exportLessonDesignDocx } from '@/lib/export-docx';
import { downloadBlackboardDiagramJpg } from '@/lib/diagram-export';

interface Props {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  data: LessonDesignData | null;
  onChange: (updated: LessonDesignData) => void;
  onRegenerate: () => void;
  isGenerating: boolean;
  onOpenPrint: () => void;
}

export default function Tab3LessonDesign({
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
        <p className="text-base font-semibold text-slate-900">尚未生成《课时教学设计》</p>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          点击下方按钮，AI 将结合《单元整体规划》严格生成包含 12 项核心要素、≥50% 动手实践时长的完整教案。
        </p>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
        >
          {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          立即生成《课时教学设计》
        </button>
      </div>
    );
  }

  const filenames = buildOfficialFilenames(basicInfo, inspiration);
  const contextSummary = `${basicInfo.textbookVersion} ${basicInfo.gradeBook} ${inspiration.lessonName} - ${inspiration.caseTitle}`;
  const isTopic5 = basicInfo.topic === '专题五';

  const totalMinutes = data.section7TeachingProcess.rows.reduce(
    (sum, r) => sum + (Number(r.durationMinutes) || 0),
    0
  );
  const handsOnMinutes = data.section7TeachingProcess.rows
    .filter((r) => r.isHandsOn)
    .reduce((sum, r) => sum + (Number(r.durationMinutes) || 0), 0);
  const handsOnPercent = totalMinutes > 0 ? Math.round((handsOnMinutes / totalMinutes) * 100) : 0;
  const handsOnOk = handsOnPercent >= 50;

  const updateProcessRow = (
    idx: number,
    patch: Partial<LessonDesignData['section7TeachingProcess']['rows'][number]>
  ) => {
    const nextRows = [...data.section7TeachingProcess.rows];
    nextRows[idx] = { ...nextRows[idx], ...patch };
    onChange({
      ...data,
      section7TeachingProcess: { ...data.section7TeachingProcess, rows: nextRows },
    });
  };

  return (
    <div className="space-y-6">
      {exportAction.error && (
        <ExportErrorBanner message={exportAction.error} onClose={exportAction.clearError} />
      )}
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900 truncate">
            《课时教学设计》12 项核心要素精修（对齐模板 2）
          </h3>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            文件名：{filenames.lessonDesignDocx} · 支持局部 AI 重写、时间核查与 A4 导出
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
            onClick={() => exportAction.run(() => exportLessonDesignDocx(basicInfo, inspiration, data))}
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

      {/* Main Editable Document Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-8">
        {/* Title & Chapter */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">教学设计主标题</label>
            <input
              type="text"
              value={data.documentTitle}
              onChange={(e) => onChange({ ...data, documentTitle: e.target.value })}
              className="w-full px-3.5 py-2 text-lg font-semibold text-slate-900 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">教材章节信息</label>
            <input
              type="text"
              value={data.chapterInfo}
              onChange={(e) => onChange({ ...data, chapterInfo: e.target.value })}
              className="w-full px-3.5 py-2 text-sm text-slate-800 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>

        {/* 1. 对应课标要求 */}
        <section className="space-y-2 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-semibold text-sky-900">一、对应课标要求</h4>
            <AiRewriteButton
              sectionName="一、对应课标要求"
              currentContent={data.section1Curriculum}
              contextSummary={contextSummary}
              onApply={(text) => onChange({ ...data, section1Curriculum: text })}
            />
          </div>
          <textarea
            rows={4}
            value={data.section1Curriculum}
            onChange={(e) => onChange({ ...data, section1Curriculum: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
          />
        </section>

        {/* 2. 教材分析 */}
        <section className="space-y-3 pt-4 border-t border-slate-100">
          <h4 className="text-base font-semibold text-sky-900">二、教材分析</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ['unitPosition', '1. 在单元中的位置'],
                ['competencyValue', '2. 核心素养价值'],
                ['progression', '3. 前后课时关联'],
                ['techImplementation', '4. 技术实现路径'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>
                <textarea
                  rows={3}
                  value={data.section2TextbookAnalysis[field]}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      section2TextbookAnalysis: {
                        ...data.section2TextbookAnalysis,
                        [field]: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
                />
              </div>
            ))}
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                5. 规范与安全说明（AI 课程须详述 AI 应用规范）
              </label>
              <textarea
                rows={2}
                value={data.section2TextbookAnalysis.aiComplianceNote}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section2TextbookAnalysis: {
                      ...data.section2TextbookAnalysis,
                      aiComplianceNote: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
        </section>

        {/* 3. 学情分析 */}
        <section className="space-y-3 pt-4 border-t border-slate-100">
          <h4 className="text-base font-semibold text-sky-900">三、学情分析（7 维度）</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ['learningExperience', '1. 学习经验'],
                ['knowledgeReserve', '2. 知识储备'],
                ['abilityLevel', '3. 能力水平'],
                ['thinkingStyle', '4. 思维特点'],
                ['interestNeeds', '5. 兴趣需求'],
                ['developmentPath', '6. 发展路径'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>
                <textarea
                  rows={2}
                  value={data.section3StudentAnalysis[field]}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      section3StudentAnalysis: {
                        ...data.section3StudentAnalysis,
                        [field]: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
                />
              </div>
            ))}
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                7. 学习困难预判与针对性应对策略
              </label>
              <textarea
                rows={3}
                value={data.section3StudentAnalysis.difficultiesAndStrategies}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section3StudentAnalysis: {
                      ...data.section3StudentAnalysis,
                      difficultiesAndStrategies: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
        </section>

        {/* 4. 教学目标 */}
        <section className="space-y-3 pt-4 border-t border-slate-100">
          <h4 className="text-base font-semibold text-sky-900">
            四、教学目标（紧扣四大核心素养）
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ['informationAwareness', '信息意识'],
                ['computationalThinking', '计算思维'],
                ['digitalLearningAndInnovation', '数字化学习与创新'],
                ['informationSocialResponsibility', '信息社会责任'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>
                <textarea
                  rows={3}
                  value={data.section4Objectives[field]}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      section4Objectives: {
                        ...data.section4Objectives,
                        [field]: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
                />
              </div>
            ))}
          </div>
        </section>

        {/* 5 & 6. 重难点与教学创新点 */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
          <div className="space-y-3">
            <h4 className="text-base font-semibold text-sky-900">五、教学重难点</h4>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">教学重点</label>
              <textarea
                rows={3}
                value={data.section5KeyDifficulties.keyPoints}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section5KeyDifficulties: {
                      ...data.section5KeyDifficulties,
                      keyPoints: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">教学难点</label>
              <textarea
                rows={3}
                value={data.section5KeyDifficulties.difficultPoints}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section5KeyDifficulties: {
                      ...data.section5KeyDifficulties,
                      difficultPoints: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-base font-semibold text-sky-900">六、教学创新点</h4>
            <div className="space-y-2.5">
              {data.section6Innovations.map((inn, idx) => (
                <div key={idx}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    创新点 {idx + 1}
                  </label>
                  <textarea
                    rows={2}
                    value={inn}
                    onChange={(e) => {
                      const next = [...data.section6Innovations];
                      next[idx] = e.target.value;
                      onChange({ ...data, section6Innovations: next });
                    }}
                    className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. 教学过程（含动手时间 ≥50% 校验条 + 3列表 + 设计意图） */}
        <section className="space-y-4 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-base font-semibold text-sky-900">
              七、教学过程（3 列表格 + 设计意图）
            </h4>
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium font-mono-nums ${
                handsOnOk
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              {handsOnOk ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              )}
              <span>
                学生动手实践时长：{handsOnMinutes} / {totalMinutes} 分钟（占比 {handsOnPercent}% ·{' '}
                {handsOnOk ? '符合 ≥50% 素养红线' : '建议调高实践环节时长至 ≥50%'}）
              </span>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-800 border-b border-slate-200">
                  <th className="p-2.5 text-left font-semibold w-[18%] border-r border-slate-200">
                    教学目标
                  </th>
                  <th className="p-2.5 text-left font-semibold w-[60%] border-r border-slate-200">
                    学习活动（教师话语 + 教师提问 + 预设学生回答 + 学生活动）
                  </th>
                  <th className="p-2.5 text-left font-semibold w-[22%]">效果评价</th>
                </tr>
              </thead>
              <tbody>
                {data.section7TeachingProcess.rows.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-200 last:border-b-0">
                    <td className="p-2.5 align-top border-r border-slate-200">
                      <textarea
                        rows={7}
                        value={row.teachingGoal}
                        onChange={(e) =>
                          updateProcessRow(idx, { teachingGoal: e.target.value })
                        }
                        className="w-full p-1.5 text-xs text-slate-800 leading-relaxed rounded border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none"
                      />
                    </td>
                    <td className="p-2.5 align-top border-r border-slate-200 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2 rounded-md border border-slate-200">
                        <input
                          type="text"
                          value={row.phaseName}
                          onChange={(e) =>
                            updateProcessRow(idx, { phaseName: e.target.value })
                          }
                          className="flex-1 min-w-[180px] text-xs font-semibold text-sky-900 bg-transparent focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <input
                            type="number"
                            min={1}
                            max={45}
                            value={row.durationMinutes}
                            onChange={(e) =>
                              updateProcessRow(idx, {
                                durationMinutes: Number(e.target.value) || 0,
                              })
                            }
                            className="w-12 px-1.5 py-0.5 text-xs font-mono-nums text-center border border-slate-300 rounded bg-white"
                          />
                          <span className="text-slate-600">分钟</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateProcessRow(idx, { isHandsOn: !row.isHandsOn })
                          }
                          className={`px-2 py-0.5 text-[11px] rounded border whitespace-nowrap shrink-0 cursor-pointer ${
                            row.isHandsOn
                              ? 'border-sky-300 bg-sky-100 text-sky-900 font-medium'
                              : 'border-slate-300 bg-white text-slate-600'
                          }`}
                        >
                          {row.isHandsOn ? '动手实践环节' : '讲授/展评环节'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-2">
                        <div>
                          <span className="text-[11px] font-semibold text-slate-600">
                            教师话语：
                          </span>
                          <textarea
                            rows={2}
                            value={row.teacherSpeech}
                            onChange={(e) =>
                              updateProcessRow(idx, { teacherSpeech: e.target.value })
                            }
                            className="w-full mt-0.5 p-1.5 text-xs text-slate-800 rounded border border-slate-200 focus:border-sky-500 focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          <div>
                            <span className="text-[11px] font-semibold text-slate-600">
                              教师提问：
                            </span>
                            <textarea
                              rows={2}
                              value={row.teacherQuestions}
                              onChange={(e) =>
                                updateProcessRow(idx, {
                                  teacherQuestions: e.target.value,
                                })
                              }
                              className="w-full mt-0.5 p-1.5 text-xs text-slate-800 rounded border border-slate-200 focus:border-sky-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <span className="text-[11px] font-semibold text-slate-600">
                              预设学生回答：
                            </span>
                            <textarea
                              rows={2}
                              value={row.expectedStudentAnswers}
                              onChange={(e) =>
                                updateProcessRow(idx, {
                                  expectedStudentAnswers: e.target.value,
                                })
                              }
                              className="w-full mt-0.5 p-1.5 text-xs text-slate-800 rounded border border-slate-200 focus:border-sky-500 focus:outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <span className="text-[11px] font-semibold text-slate-600">
                            学生活动：
                          </span>
                          <textarea
                            rows={2}
                            value={row.studentActivity}
                            onChange={(e) =>
                              updateProcessRow(idx, { studentActivity: e.target.value })
                            }
                            className="w-full mt-0.5 p-1.5 text-xs text-slate-800 rounded border border-slate-200 focus:border-sky-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    </td>
                    <td className="p-2.5 align-top">
                      <textarea
                        rows={7}
                        value={row.evaluation}
                        onChange={(e) =>
                          updateProcessRow(idx, { evaluation: e.target.value })
                        }
                        className="w-full p-1.5 text-xs text-slate-800 leading-relaxed rounded border border-transparent hover:border-slate-200 focus:border-sky-500 focus:outline-none"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-sm font-medium text-slate-800">
                表格下方附带：整体设计意图
              </label>
              <AiRewriteButton
                sectionName="教学过程整体设计意图"
                currentContent={data.section7TeachingProcess.designIntent}
                contextSummary={contextSummary}
                onApply={(text) =>
                  onChange({
                    ...data,
                    section7TeachingProcess: {
                      ...data.section7TeachingProcess,
                      designIntent: text,
                    },
                  })
                }
              />
            </div>
            <textarea
              rows={3}
              value={data.section7TeachingProcess.designIntent}
              onChange={(e) =>
                onChange({
                  ...data,
                  section7TeachingProcess: {
                    ...data.section7TeachingProcess,
                    designIntent: e.target.value,
                  },
                })
              }
              className="w-full px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
            />
          </div>
        </section>

        {/* 8. 学习评价设计 */}
        <section className="space-y-3 pt-4 border-t border-slate-100">
          <h4 className="text-base font-semibold text-sky-900">
            八、学习评价设计（“教—学—评”一致性与可操作量表）
          </h4>
          <textarea
            rows={3}
            value={data.section8Evaluation.overview}
            onChange={(e) =>
              onChange({
                ...data,
                section8Evaluation: { ...data.section8Evaluation, overview: e.target.value },
              })
            }
            className="w-full px-3.5 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
          />
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-800 border-b border-slate-200">
                  <th className="p-2.5 text-left font-semibold w-[18%] border-r border-slate-200">
                    评价维度
                  </th>
                  <th className="p-2.5 text-center font-semibold w-[10%] border-r border-slate-200">
                    权重
                  </th>
                  <th className="p-2.5 text-left font-semibold w-[24%] border-r border-slate-200">
                    优秀 (A)
                  </th>
                  <th className="p-2.5 text-left font-semibold w-[24%] border-r border-slate-200">
                    良好 (B)
                  </th>
                  <th className="p-2.5 text-left font-semibold w-[24%]">待改进 (C)</th>
                </tr>
              </thead>
              <tbody>
                {data.section8Evaluation.rubricTable.map((r, i) => (
                  <tr key={i} className="border-b border-slate-200 last:border-b-0">
                    <td className="p-2 font-medium text-slate-900 border-r border-slate-200">
                      {r.dimension}
                    </td>
                    <td className="p-2 text-center font-mono-nums border-r border-slate-200">
                      {r.weight}
                    </td>
                    <td className="p-2 text-slate-700 border-r border-slate-200">
                      {r.levelExcellent}
                    </td>
                    <td className="p-2 text-slate-700 border-r border-slate-200">
                      {r.levelGood}
                    </td>
                    <td className="p-2 text-slate-700">{r.levelNeedsWork}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 9. 板书设计 */}
        <section className="space-y-4 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-semibold text-sky-900">九、板书设计（含思维路径图）</h4>
            <button
              type="button"
              disabled={exportAction.busy}
              onClick={() =>
                exportAction.run(() =>
                  downloadBlackboardDiagramJpg(
                    data.section9Blackboard.diagram,
                    filenames.blackboardDiagramJpg
                  )
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 text-xs font-medium hover:bg-sky-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exportAction.busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageDown className="w-4 h-4" />}
              导出高清 JPG（≥300dpi等效）
            </button>
          </div>
          <textarea
            rows={4}
            value={data.section9Blackboard.textLayout}
            onChange={(e) =>
              onChange({
                ...data,
                section9Blackboard: { ...data.section9Blackboard, textLayout: e.target.value },
              })
            }
            className="w-full px-3.5 py-2.5 text-xs font-mono text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
          />
          <BlackboardDiagram data={data.section9Blackboard.diagram} />
        </section>

        {/* 10. 特色学习资源 */}
        <section className="space-y-3 pt-4 border-t border-slate-100">
          <h4 className="text-base font-semibold text-sky-900">
            十、特色学习资源分析、技术手段应用
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
              <p className="text-xs font-semibold text-slate-900">
                1. 物理环境（实验器材、多媒体、智能终端）
              </p>
              <textarea
                rows={4}
                value={data.section10Resources.physicalEnvironment.join('\n')}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section10Resources: {
                      ...data.section10Resources,
                      physicalEnvironment: e.target.value.split('\n'),
                    },
                  })
                }
                className="w-full p-2.5 text-xs text-slate-700 leading-relaxed rounded border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
              />
            </div>
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
              <p className="text-xs font-semibold text-slate-900">
                2. 虚拟环境（数字资源、软件工具、网络平台）
              </p>
              <textarea
                rows={4}
                value={data.section10Resources.virtualEnvironment.join('\n')}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section10Resources: {
                      ...data.section10Resources,
                      virtualEnvironment: e.target.value.split('\n'),
                    },
                  })
                }
                className="w-full p-2.5 text-xs text-slate-700 leading-relaxed rounded border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
        </section>

        {/* 11. 教学反思（含专题五AI伦理红线联动） */}
        <section className="space-y-4 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-semibold text-sky-900">十一、教学反思</h4>
            {isTopic5 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                已触发“专题五：人工智能教育”红线联动，须完备以下三项伦理与合规反思
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                1. 学习者分析与目标达成对比反思
              </label>
              <textarea
                rows={4}
                value={data.section11Reflection.generalReflection}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section11Reflection: {
                      ...data.section11Reflection,
                      generalReflection: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                2. 后续教学改进设想
              </label>
              <textarea
                rows={4}
                value={data.section11Reflection.improvementPlan}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section11Reflection: {
                      ...data.section11Reflection,
                      improvementPlan: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>

          {/* Topic 5 Linked Mandatory Block */}
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              isTopic5
                ? 'border-amber-300 bg-amber-50/40'
                : 'border-slate-200 bg-slate-50/50'
            }`}
          >
            <p className="text-xs font-semibold text-slate-900">
              人工智能伦理、安全合规与素养观察专项（专题五必查项）
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ① 涉及的技术潜在伦理风险点
                </label>
                <textarea
                  rows={4}
                  value={data.section11Reflection.aiEthicsRiskPoints}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      section11Reflection: {
                        ...data.section11Reflection,
                        aiEthicsRiskPoints: e.target.value,
                      },
                    })
                  }
                  className="w-full p-2.5 text-xs text-slate-800 leading-relaxed rounded border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ② 采取的教育引导与合规保障措施
                </label>
                <textarea
                  rows={4}
                  value={data.section11Reflection.aiGuidanceAndCompliance}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      section11Reflection: {
                        ...data.section11Reflection,
                        aiGuidanceAndCompliance: e.target.value,
                      },
                    })
                  }
                  className="w-full p-2.5 text-xs text-slate-800 leading-relaxed rounded border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ③ 学生人工智能素养培育具体成效观察
                </label>
                <textarea
                  rows={4}
                  value={data.section11Reflection.aiLiteracyObservation}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      section11Reflection: {
                        ...data.section11Reflection,
                        aiLiteracyObservation: e.target.value,
                      },
                    })
                  }
                  className="w-full p-2.5 text-xs text-slate-800 leading-relaxed rounded border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 12. 作业设计 */}
        <section className="space-y-4 pt-4 border-t border-slate-100">
          <h4 className="text-base font-semibold text-sky-900">
            十二、作业设计（区分必做作业与选做作业）
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ['overallIntent', '整体设计意图'],
                ['assessmentIdea', '达标检测思路'],
                ['keyAbilityFocus', '关键能力考查思考'],
                ['difficultyAndNotes', '难度等级与操作安全注意事项'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>
                <textarea
                  rows={2}
                  value={data.section12Homework[field]}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      section12Homework: {
                        ...data.section12Homework,
                        [field]: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-xs text-slate-800 leading-relaxed rounded-lg border border-slate-200 focus:outline-none focus:border-sky-600"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg border border-sky-200 bg-sky-50/40 space-y-2">
              <p className="text-xs font-semibold text-sky-950">必做作业（面向全体达标）</p>
              <textarea
                rows={4}
                value={data.section12Homework.mandatoryTasks.join('\n')}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section12Homework: {
                      ...data.section12Homework,
                      mandatoryTasks: e.target.value.split('\n'),
                    },
                  })
                }
                className="w-full p-2.5 text-xs text-slate-800 leading-relaxed rounded border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
              />
            </div>
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
              <p className="text-xs font-semibold text-slate-900">选做作业（面向分层拓展创新）</p>
              <textarea
                rows={4}
                value={data.section12Homework.optionalTasks.join('\n')}
                onChange={(e) =>
                  onChange({
                    ...data,
                    section12Homework: {
                      ...data.section12Homework,
                      optionalTasks: e.target.value.split('\n'),
                    },
                  })
                }
                className="w-full p-2.5 text-xs text-slate-800 leading-relaxed rounded border border-slate-200 bg-white focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
