'use client';

import React from 'react';
import { ArrowRight, Check, Lock, AlertCircle } from 'lucide-react';
import {
  GRADE_OPTIONS,
  TEXTBOOK_VERSIONS,
  TOPIC_OPTIONS,
  TeacherBasicInfo,
  TopicId,
  GradeLevel,
} from '@/types/case-study';

interface Props {
  data: TeacherBasicInfo;
  onChange: (updated: TeacherBasicInfo) => void;
  onNext: () => void;
}

export default function Step1BasicInfo({ data, onChange, onNext }: Props) {
  const update = <K extends keyof TeacherBasicInfo>(key: K, value: TeacherBasicInfo[K]) => {
    onChange({ ...data, [key]: value });
  };

  const canProceed = data.teacherName.trim().length > 0 && data.schoolName.trim().length > 0;

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">第 1 步 · 申报基础信息</p>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            教师与案例基础信息配置
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            已为您预填常用区域与单位信息，所有字段均将自动同步至《基本信息表》与标准化导出文件名。
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0">
          <Lock className="w-3.5 h-3.5 text-slate-400" />
          <span>申报学段已锁定：初中 · 信息科技</span>
        </div>
      </div>

      {/* Form Grid: Personal & School Info */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <h3 className="text-base font-semibold text-slate-900">01. 申报教师与单位信息</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              教师姓名 <span className="text-rose-600">* 必填</span>
            </label>
            <input
              type="text"
              value={data.teacherName}
              onChange={(e) => update('teacherName', e.target.value)}
              placeholder="请输入真实姓名（如：张伟）"
              className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 ${
                !data.teacherName.trim() ? 'border-amber-300 bg-amber-50/30' : 'border-slate-300'
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">所在省份</label>
            <input
              type="text"
              value={data.province}
              onChange={(e) => update('province', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">所在市/区</label>
            <input
              type="text"
              value={data.city}
              onChange={(e) => update('city', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              工作单位 <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={data.schoolName}
              onChange={(e) => update('schoolName', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">职称 / 职务</label>
            <input
              type="text"
              value={data.jobTitle}
              onChange={(e) => update('jobTitle', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">联系电话</label>
            <input
              type="tel"
              value={data.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="11位手机号码"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 font-mono-nums focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">电子邮箱</label>
            <input
              type="email"
              value={data.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="用于接收评审通知"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">邮政编码</label>
            <input
              type="text"
              value={data.postalCode}
              onChange={(e) => update('postalCode', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 font-mono-nums focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">详细联系地址</label>
            <input
              type="text"
              value={data.address}
              onChange={(e) => update('address', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>
        </div>

        {/* Publication & Co-teachers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4 border-t border-slate-100">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              是否曾发表或参加其他遴选活动
            </label>
            <div className="flex flex-wrap items-center gap-4">
              {(['否', '是'] as const).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => update('hasPublishedBefore', choice)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    data.hasPublishedBefore === choice
                      ? 'border-sky-600 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      data.hasPublishedBefore === choice
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-300'
                    }`}
                  >
                    {data.hasPublishedBefore === choice && <Check className="w-2.5 h-2.5" />}
                  </span>
                  {choice === '否' ? '否（首次申报）' : '是（需说明名称）'}
                </button>
              ))}
            </div>
            {data.hasPublishedBefore === '是' && (
              <input
                type="text"
                value={data.publishedDetail}
                onChange={(e) => update('publishedDetail', e.target.value)}
                placeholder="请填写曾发表刊物或参加的遴选活动具体名称"
                className="mt-2.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              其他参与教师及工作单位（选填）
            </label>
            <input
              type="text"
              value={data.coTeachers}
              onChange={(e) => update('coTeachers', e.target.value)}
              placeholder="如：李明（安徽省颍上县耿棚中学） · 提示：多人合作仅由一人提交"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
          </div>
        </div>
      </section>

      {/* Curriculum & Textbook Config */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h3 className="text-base font-semibold text-slate-900">02. 学段、年级与教材版本</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">申报学段</label>
            <div className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-slate-100 text-slate-600 flex items-center justify-between">
              <span>初中（信息科技学科）</span>
              <Lock className="w-3.5 h-3.5 text-slate-400" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">年级与册次</label>
            <select
              value={data.gradeBook}
              onChange={(e) => update('gradeBook', e.target.value as GradeLevel)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              教材版本（支持自定义输入）
            </label>
            <input
              type="text"
              value={data.textbookVersion}
              onChange={(e) => update('textbookVersion', e.target.value)}
              placeholder="如：浙教版 / 人教版 / 沪科版"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {TEXTBOOK_VERSIONS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => update('textbookVersion', v)}
                  className={`px-2 py-1 text-xs rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    data.textbookVersion === v
                      ? 'border-sky-600 bg-sky-50 text-sky-800 font-medium'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Topic Selection (5选1单选卡片) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">03. 所属专题（5 选 1）</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              选择最贴合本课设计特征的参赛专题；专题五将自动启用“AI 伦理风险与合规反思”红线联动。
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {TOPIC_OPTIONS.map((topic) => {
            const selected = data.topic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => update('topic', topic.id as TopicId)}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  selected
                    ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`text-sm font-semibold ${
                        selected ? 'text-sky-900' : 'text-slate-900'
                      }`}
                    >
                      {topic.title}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                        selected ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300'
                      }`}
                    >
                      {selected && <Check className="w-2.5 h-2.5" />}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{topic.subtitle}</p>
                </div>
                <p
                  className={`text-[11px] pt-2 border-t ${
                    selected
                      ? 'border-sky-200 text-sky-800 font-medium'
                      : 'border-slate-100 text-slate-500'
                  }`}
                >
                  {topic.focus}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Action */}
      <div className="flex items-center justify-between gap-4 pt-2">
        {!canProceed ? (
          <div className="flex items-center gap-2 text-xs text-amber-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>请先填写「教师姓名」和「工作单位」，再进入下一步</span>
          </div>
        ) : (
          <div className="text-xs text-slate-500">
            基础信息已完整，下一步可输入单元课时与教学构想
          </div>
        )}

        <button
          type="button"
          onClick={onNext}
          disabled={!canProceed}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          下一步：教学灵感与学情输入
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
