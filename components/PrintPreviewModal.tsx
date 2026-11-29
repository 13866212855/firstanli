'use client';

import React, { useEffect, useRef } from 'react';
import { Printer, X, FileCheck2 } from 'lucide-react';
import {
  LessonDesignData,
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  WorksheetData,
} from '@/types/case-study';
import UnitStructureDiagram from '@/components/diagrams/UnitStructureDiagram';
import BlackboardDiagram from '@/components/diagrams/BlackboardDiagram';

export type PrintDocType = 'basicInfo' | 'unitPlan' | 'lessonDesign' | 'worksheet';

interface Props {
  docType: PrintDocType | null;
  onClose: () => void;
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  unitPlan: UnitPlanData | null;
  lessonDesign: LessonDesignData | null;
  worksheet: WorksheetData | null;
}

const DOC_TITLES: Record<PrintDocType, string> = {
  basicInfo: '申报案例基本信息表（A4 规范排版）',
  unitPlan: '单元整体规划（A4 规范排版）',
  lessonDesign: '课时教学设计（A4 规范排版）',
  worksheet: '学生课堂学习任务单（A4 规范排版）',
};

export default function PrintPreviewModal({
  docType,
  onClose,
  basicInfo,
  inspiration,
  unitPlan,
  lessonDesign,
  worksheet,
}: Props) {
  // onClose 是父组件内联箭头函数，每次渲染都会变；用 ref 承接以免 effect 反复重挂
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // 打开期间：Esc 关闭 + 锁定背景滚动（关闭/卸载时恢复）
  useEffect(() => {
    if (!docType) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [docType]);

  if (!docType) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={DOC_TITLES[docType]}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex flex-col overflow-y-auto print:static print:bg-white print:overflow-visible print:backdrop-blur-none"
    >
      {/* Toolbar (hidden during print) */}
      <div className="no-print sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <FileCheck2 className="w-5 h-5 text-sky-600 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 truncate">
              {DOC_TITLES[docType]}
            </h3>
            <p className="text-xs text-slate-500 truncate">
              纸张 A4（210×297mm） · 页边距 Word 常规（上下 25.4mm / 左右 31.8mm） · 打印弹窗选择“另存为 PDF”即可导出无乱码矢量 PDF
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            立即打印 / 另存为 PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
            关闭预览
          </button>
        </div>
      </div>

      {/* Printable A4 Sheet Root */}
      <div className="flex-1 py-8 px-4 flex justify-center print:p-0 print:block">
        <div
          id="a4-print-root"
          className="a4-document-sheet w-full max-w-[210mm] bg-white border border-slate-300 shadow-sm px-[31.8mm] py-[25.4mm] text-[10.5pt] print:shadow-none print:border-none"
        >
          {docType === 'basicInfo' && (
            <div>
              <p className="text-center text-xs text-slate-600 mb-1">
                新课程背景下教学创新案例征集（第一批）——信息科技学科
              </p>
              <h1 className="text-center text-xl font-bold text-slate-950 mb-5">
                申报案例基本信息表
              </h1>
              <table className="w-full border-collapse border border-slate-700 text-[10pt]">
                <tbody>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5 w-[24%]">
                      教师姓名
                    </td>
                    <td className="border border-slate-600 p-2.5 w-[26%]">
                      {basicInfo.teacherName || '（请填写）'}
                    </td>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5 w-[22%]">
                      所在地区
                    </td>
                    <td className="border border-slate-600 p-2.5 w-[28%]">
                      {basicInfo.province} {basicInfo.city}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      工作单位
                    </td>
                    <td className="border border-slate-600 p-2.5" colSpan={3}>
                      {basicInfo.schoolName}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      职称/职务
                    </td>
                    <td className="border border-slate-600 p-2.5">{basicInfo.jobTitle}</td>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      联系电话
                    </td>
                    <td className="border border-slate-600 p-2.5">{basicInfo.phone}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      电子邮箱
                    </td>
                    <td className="border border-slate-600 p-2.5">{basicInfo.email}</td>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      邮政编码
                    </td>
                    <td className="border border-slate-600 p-2.5">{basicInfo.postalCode}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      联系地址
                    </td>
                    <td className="border border-slate-600 p-2.5" colSpan={3}>
                      {basicInfo.address}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      申报学段及学科
                    </td>
                    <td className="border border-slate-600 p-2.5">
                      {basicInfo.stage} · 信息科技
                    </td>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      教材与年级
                    </td>
                    <td className="border border-slate-600 p-2.5">
                      {basicInfo.textbookVersion} {basicInfo.gradeBook}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      案例名称
                    </td>
                    <td className="border border-slate-600 p-2.5 font-bold" colSpan={3}>
                      {inspiration.caseTitle}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      所属专题
                    </td>
                    <td className="border border-slate-600 p-2.5" colSpan={3}>
                      {basicInfo.topic}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      是否曾发表或参加其他遴选活动
                    </td>
                    <td className="border border-slate-600 p-2.5" colSpan={3}>
                      {basicInfo.hasPublishedBefore === '是'
                        ? `☑ 是（${basicInfo.publishedDetail || '未填写名称'}）   □ 否`
                        : '□ 是   ☑ 否'}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      其他参与教师及工作单位
                    </td>
                    <td className="border border-slate-600 p-2.5" colSpan={3}>
                      {basicInfo.coTeachers || '无（单人独立申报；如多人合作仅由一人提交）'}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-600 bg-slate-50 font-bold text-center p-2.5">
                      学校意见
                    </td>
                    <td className="border border-slate-600 p-4" colSpan={3}>
                      <p className="indent-8 mb-6 leading-relaxed">
                        经学校审核，该教学创新案例意识形态导向正确，政治立场坚定，严格遵循国家教育方针；内容源于本校真实教育教学实践，确系作者原创，著作权归属明确且不存在学术不端或侵权问题。同意推荐报送参加“新课程背景下教学创新案例征集（第一批）——信息科技学科”遴选活动。
                      </p>
                      <div className="text-right space-y-2 pr-4">
                        <p>学校审核人签字：__________________</p>
                        <p>单位公章（加盖公章）：                </p>
                        <p>        年      月      日</p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {docType === 'unitPlan' && unitPlan && (
            <div>
              <h1 className="text-center text-xl font-bold text-slate-950 mb-2">
                {unitPlan.documentTitle}
              </h1>
              <p className="text-center text-xs text-slate-600 mb-6">
                {basicInfo.schoolName} · {basicInfo.teacherName || '教师姓名'} · {basicInfo.topic}
              </p>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-2">一、单元内容分析</h2>
              <h3 className="text-sm font-bold text-slate-900 mb-1">1. 对应课标要求</h3>
              <p className="indent-8 mb-4 whitespace-pre-line">{unitPlan.curriculumAlignment}</p>

              <h3 className="text-sm font-bold text-slate-900 mb-2">2. 教材呈现内容分析</h3>
              <table className="w-full border-collapse border border-slate-700 text-[9.5pt] mb-5">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-600 p-2 w-[18%]">课时/题目</th>
                    <th className="border border-slate-600 p-2 w-[26%]">主要内容</th>
                    <th className="border border-slate-600 p-2 w-[30%]">对应的课标内容要求</th>
                    <th className="border border-slate-600 p-2 w-[26%]">落实的核心素养</th>
                  </tr>
                </thead>
                <tbody>
                  {unitPlan.textbookAnalysisTable.map((row, i) => (
                    <tr key={i}>
                      <td className="border border-slate-600 p-2 font-semibold">{row.lessonTitle}</td>
                      <td className="border border-slate-600 p-2">{row.mainContent}</td>
                      <td className="border border-slate-600 p-2">{row.curriculumStandard}</td>
                      <td className="border border-slate-600 p-2">{row.coreCompetencies}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h2 className="text-base font-bold text-sky-900 mt-5 mb-2">二、单元内容结构</h2>
              <p className="indent-8 mb-3 whitespace-pre-line">{unitPlan.structureSummary}</p>
              <div className="mb-5">
                <UnitStructureDiagram data={unitPlan.structureDiagram} />
              </div>

              <h2 className="text-base font-bold text-sky-900 mt-5 mb-2">
                三、单元教学目标与课时教学目标
              </h2>
              <table className="w-full border-collapse border border-slate-700 text-[9.5pt] mb-5">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-600 p-2 w-[32%]">单元教学目标</th>
                    <th className="border border-slate-600 p-2 w-[30%]">课时内容</th>
                    <th className="border border-slate-600 p-2 w-[38%]">课时教学目标</th>
                  </tr>
                </thead>
                <tbody>
                  {unitPlan.goalMappingTable.map((row, i) => (
                    <tr key={i}>
                      <td className="border border-slate-600 p-2">{row.unitGoal}</td>
                      <td className="border border-slate-600 p-2">{row.lessonContent}</td>
                      <td className="border border-slate-600 p-2">{row.lessonGoal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h2 className="text-base font-bold text-sky-900 mt-5 mb-2">四、单元教学设计创新点</h2>
              <div className="space-y-3">
                {unitPlan.innovations.map((inn, i) => (
                  <div key={i}>
                    <p className="font-bold">
                      创新点 {i + 1}：{inn.title}
                    </p>
                    <p className="indent-8">
                      <span className="font-bold">【“新”在哪里】</span>
                      {inn.whatsNew}
                    </p>
                    <p className="indent-8">
                      <span className="font-bold">【解决的教学痛点】</span>
                      {inn.painPointSolved}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {docType === 'lessonDesign' && lessonDesign && (
            <div>
              <h1 className="text-center text-xl font-bold text-slate-950 mb-2">
                {lessonDesign.documentTitle}
              </h1>
              <p className="text-center text-xs text-slate-600 mb-4">
                申报教师：{basicInfo.teacherName || '教师姓名'} · {basicInfo.schoolName} · {basicInfo.topic} · 课时：{lessonDesign.totalDurationMinutes}分钟
              </p>
              <p className="mb-4 text-xs text-slate-700">
                <span className="font-bold">教材章节：</span>
                {lessonDesign.chapterInfo}
              </p>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">一、对应课标要求</h2>
              <p className="indent-8 mb-3">{lessonDesign.section1Curriculum}</p>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">二、教材分析</h2>
              <div className="space-y-1 mb-3">
                <p><span className="font-bold">1. 在单元中的位置：</span>{lessonDesign.section2TextbookAnalysis.unitPosition}</p>
                <p><span className="font-bold">2. 核心素养价值：</span>{lessonDesign.section2TextbookAnalysis.competencyValue}</p>
                <p><span className="font-bold">3. 前后课时关联：</span>{lessonDesign.section2TextbookAnalysis.progression}</p>
                <p><span className="font-bold">4. 技术实现路径：</span>{lessonDesign.section2TextbookAnalysis.techImplementation}</p>
                <p><span className="font-bold">5. 规范与安全说明：</span>{lessonDesign.section2TextbookAnalysis.aiComplianceNote}</p>
              </div>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">三、学情分析</h2>
              <div className="space-y-1 mb-3">
                <p><span className="font-bold">1. 学习经验：</span>{lessonDesign.section3StudentAnalysis.learningExperience}</p>
                <p><span className="font-bold">2. 知识储备：</span>{lessonDesign.section3StudentAnalysis.knowledgeReserve}</p>
                <p><span className="font-bold">3. 能力水平：</span>{lessonDesign.section3StudentAnalysis.abilityLevel}</p>
                <p><span className="font-bold">4. 思维特点：</span>{lessonDesign.section3StudentAnalysis.thinkingStyle}</p>
                <p><span className="font-bold">5. 兴趣需求：</span>{lessonDesign.section3StudentAnalysis.interestNeeds}</p>
                <p><span className="font-bold">6. 发展路径：</span>{lessonDesign.section3StudentAnalysis.developmentPath}</p>
                <p><span className="font-bold">7. 学习困难与应对策略：</span>{lessonDesign.section3StudentAnalysis.difficultiesAndStrategies}</p>
              </div>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">四、教学目标</h2>
              <div className="space-y-1 mb-3">
                <p><span className="font-bold">【信息意识】</span>{lessonDesign.section4Objectives.informationAwareness}</p>
                <p><span className="font-bold">【计算思维】</span>{lessonDesign.section4Objectives.computationalThinking}</p>
                <p><span className="font-bold">【数字化学习与创新】</span>{lessonDesign.section4Objectives.digitalLearningAndInnovation}</p>
                <p><span className="font-bold">【信息社会责任】</span>{lessonDesign.section4Objectives.informationSocialResponsibility}</p>
              </div>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">五、教学重难点</h2>
              <p><span className="font-bold">【教学重点】</span>{lessonDesign.section5KeyDifficulties.keyPoints}</p>
              <p className="mb-3"><span className="font-bold">【教学难点】</span>{lessonDesign.section5KeyDifficulties.difficultPoints}</p>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">六、教学创新点</h2>
              <ol className="list-decimal pl-6 space-y-1 mb-4">
                {lessonDesign.section6Innovations.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ol>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-2">七、教学过程</h2>
              <table className="w-full border-collapse border border-slate-700 text-[9pt] mb-3">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-600 p-2 w-[18%]">教学目标</th>
                    <th className="border border-slate-600 p-2 w-[60%]">
                      学习活动（教师话语、提问、预设回答与学生活动）
                    </th>
                    <th className="border border-slate-600 p-2 w-[22%]">效果评价</th>
                  </tr>
                </thead>
                <tbody>
                  {lessonDesign.section7TeachingProcess.rows.map((row, idx) => (
                    <tr key={idx}>
                      <td className="border border-slate-600 p-2 align-top">{row.teachingGoal}</td>
                      <td className="border border-slate-600 p-2 align-top space-y-1">
                        <p className="font-bold text-sky-900">
                          {row.phaseName}（{row.durationMinutes}分钟 · {row.isHandsOn ? '学生动手实践' : '教师引导/展评'}）
                        </p>
                        <p><span className="font-bold">【教师话语】</span>{row.teacherSpeech}</p>
                        <p><span className="font-bold">【教师提问】</span>{row.teacherQuestions}</p>
                        <p><span className="font-bold">【预设学生回答】</span>{row.expectedStudentAnswers}</p>
                        <p><span className="font-bold">【学生活动】</span>{row.studentActivity}</p>
                      </td>
                      <td className="border border-slate-600 p-2 align-top">{row.evaluation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="font-bold mb-1">设计意图：</p>
              <p className="indent-8 mb-4">{lessonDesign.section7TeachingProcess.designIntent}</p>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">八、学习评价设计</h2>
              <p className="indent-8 mb-2">{lessonDesign.section8Evaluation.overview}</p>
              <table className="w-full border-collapse border border-slate-700 text-[9pt] mb-4">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-600 p-2 w-[18%]">评价维度</th>
                    <th className="border border-slate-600 p-2 w-[10%]">权重</th>
                    <th className="border border-slate-600 p-2 w-[24%]">优秀 (A)</th>
                    <th className="border border-slate-600 p-2 w-[24%]">良好 (B)</th>
                    <th className="border border-slate-600 p-2 w-[24%]">待改进 (C)</th>
                  </tr>
                </thead>
                <tbody>
                  {lessonDesign.section8Evaluation.rubricTable.map((r, i) => (
                    <tr key={i}>
                      <td className="border border-slate-600 p-2 font-bold">{r.dimension}</td>
                      <td className="border border-slate-600 p-2 text-center">{r.weight}</td>
                      <td className="border border-slate-600 p-2">{r.levelExcellent}</td>
                      <td className="border border-slate-600 p-2">{r.levelGood}</td>
                      <td className="border border-slate-600 p-2">{r.levelNeedsWork}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">九、板书设计</h2>
              <p className="whitespace-pre-line mb-3">{lessonDesign.section9Blackboard.textLayout}</p>
              <div className="mb-4">
                <BlackboardDiagram data={lessonDesign.section9Blackboard.diagram} />
              </div>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">
                十、特色学习资源分析、技术手段应用
              </h2>
              <p className="font-bold">1. 物理环境：</p>
              <ul className="list-disc pl-6 mb-2">
                {lessonDesign.section10Resources.physicalEnvironment.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
              <p className="font-bold">2. 虚拟环境：</p>
              <ul className="list-disc pl-6 mb-3">
                {lessonDesign.section10Resources.virtualEnvironment.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">十一、教学反思</h2>
              <div className="space-y-1.5 mb-4">
                <p><span className="font-bold">1. 达成度与对比反思：</span>{lessonDesign.section11Reflection.generalReflection}</p>
                <p><span className="font-bold">2. 改进设想：</span>{lessonDesign.section11Reflection.improvementPlan}</p>
                <p><span className="font-bold">3. ①潜在伦理风险点：</span>{lessonDesign.section11Reflection.aiEthicsRiskPoints}</p>
                <p><span className="font-bold">4. ②教育引导与合规保障措施：</span>{lessonDesign.section11Reflection.aiGuidanceAndCompliance}</p>
                <p><span className="font-bold">5. ③学生AI/数字素养培育成效观察：</span>{lessonDesign.section11Reflection.aiLiteracyObservation}</p>
              </div>

              <h2 className="text-base font-bold text-sky-900 mt-4 mb-1">十二、作业设计</h2>
              <p><span className="font-bold">【整体设计意图】</span>{lessonDesign.section12Homework.overallIntent}</p>
              <p><span className="font-bold">【达标检测思路】</span>{lessonDesign.section12Homework.assessmentIdea}</p>
              <p><span className="font-bold">【关键能力考查】</span>{lessonDesign.section12Homework.keyAbilityFocus}</p>
              <p className="mb-2"><span className="font-bold">【难度与注意事项】</span>{lessonDesign.section12Homework.difficultyAndNotes}</p>
              <p className="font-bold">（一）必做作业：</p>
              <ol className="list-decimal pl-6 mb-2">
                {lessonDesign.section12Homework.mandatoryTasks.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ol>
              <p className="font-bold">（二）选做作业：</p>
              <ol className="list-decimal pl-6">
                {lessonDesign.section12Homework.optionalTasks.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ol>
            </div>
          )}

          {docType === 'worksheet' && worksheet && (
            <div>
              <h1 className="text-center text-xl font-bold text-slate-950 mb-2">
                {worksheet.title}
              </h1>
              <p className="text-center text-xs text-slate-700 mb-4 border-b border-slate-400 pb-2">
                {worksheet.studentInfoLine}
              </p>
              <p className="mb-4">
                <span className="font-bold">【真实情境任务】</span>
                {worksheet.scenarioContext}
              </p>

              {worksheet.tasks.map((task, tIdx) => (
                <div key={tIdx} className="mb-5">
                  <h2 className="text-sm font-bold text-sky-900 mb-1">
                    {task.stepNumber} {task.taskTitle}
                  </h2>
                  <p className="indent-8 mb-2">{task.guidance}</p>
                  <p className="text-xs font-bold mb-1">{task.recordPrompt}</p>
                  <table className="w-full border-collapse border border-slate-700 text-[9.5pt]">
                    <thead>
                      <tr className="bg-slate-100">
                        {task.tableColumns.map((col, cIdx) => (
                          <th key={cIdx} className="border border-slate-600 p-2 text-center">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: Math.max(task.emptyRowCount, 2) }).map((_, rIdx) => (
                        <tr key={rIdx}>
                          {task.tableColumns.map((_, cIdx) => (
                            <td key={cIdx} className="border border-slate-600 p-3 h-9">
                              &nbsp;
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}

              <h2 className="text-sm font-bold text-sky-900 mt-4 mb-2">课堂学习自评与互评表</h2>
              <table className="w-full border-collapse border border-slate-700 text-[9.5pt] mb-4">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-600 p-2 w-[26%]">评价项目</th>
                    <th className="border border-slate-600 p-2 w-[37%]">学生自评</th>
                    <th className="border border-slate-600 p-2 w-[37%]">同伴/小组互评</th>
                  </tr>
                </thead>
                <tbody>
                  {worksheet.selfAndPeerEval.map((item, i) => (
                    <tr key={i}>
                      <td className="border border-slate-600 p-2 font-bold">{item.criterion}</td>
                      <td className="border border-slate-600 p-2">□ {item.selfCheckPrompt}</td>
                      <td className="border border-slate-600 p-2">□ {item.peerCommentPrompt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h2 className="text-sm font-bold text-sky-900 mb-1">课后微思考</h2>
              <p className="indent-8">{worksheet.reflectionQuestion}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
