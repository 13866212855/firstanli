'use client';

import React from 'react';
import { UnitStructureDiagramData } from '@/types/case-study';

interface Props {
  data: UnitStructureDiagramData;
}

const ACCENTS = [
  { fill: '#0284C7', tint: '#F0F9FF', stroke: '#BAE6FD' },
  { fill: '#0D9488', tint: '#F0FDFA', stroke: '#99F6E4' },
  { fill: '#2563EB', tint: '#EFF6FF', stroke: '#BFDBFE' },
  { fill: '#4F46E5', tint: '#EEF2FF', stroke: '#C7D2FE' },
  { fill: '#0369A1', tint: '#F0F9FF', stroke: '#BAE6FD' },
];

export default function UnitStructureDiagram({ data }: Props) {
  const branches = (data.branches || []).slice(0, 5);
  const count = Math.max(branches.length, 1);

  return (
    <div className="w-full bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
      {/* Header & Core Hub */}
      <div className="text-center mb-4">
        <p className="text-xs font-medium text-sky-700 tracking-wide mb-1">单元内容结构图</p>
        <div className="inline-block max-w-2xl bg-sky-600 text-white rounded-xl px-6 py-3">
          <h4 className="text-base sm:text-lg font-semibold leading-snug">
            {data.centerTitle || '单元核心大概念'}
          </h4>
          {data.coreConcept && (
            <p className="text-xs text-sky-100 mt-1">{data.coreConcept}</p>
          )}
        </div>
      </div>

      {/* Connector SVG */}
      <div className="hidden md:block w-full h-8 -my-1" aria-hidden="true">
        <svg viewBox="0 0 1000 40" className="w-full h-full overflow-visible" preserveAspectRatio="none">
          <line x1="500" y1="0" x2="500" y2="20" stroke="#64748B" strokeWidth="2.5" />
          {count > 1 && (
            <line
              x1={1000 / (count * 2)}
              y1="20"
              x2={1000 - 1000 / (count * 2)}
              y2="20"
              stroke="#64748B"
              strokeWidth="2.5"
            />
          )}
          {branches.map((_, idx) => {
            const cx = ((idx + 0.5) / count) * 1000;
            return (
              <g key={idx}>
                <line x1={cx} y1="20" x2={cx} y2="40" stroke="#64748B" strokeWidth="2.5" />
                <polygon points={`${cx},40 ${cx - 5},32 ${cx + 5},32`} fill="#64748B" />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Branches Grid */}
      <div
        className="grid gap-3 mt-2"
        style={{
          gridTemplateColumns: `repeat(${Math.min(count, 5)}, minmax(0, 1fr))`,
        }}
      >
        {branches.map((branch, idx) => {
          const theme = ACCENTS[idx % ACCENTS.length];
          return (
            <div
              key={idx}
              className="flex flex-col rounded-lg border bg-white overflow-hidden"
              style={{ borderColor: theme.stroke }}
            >
              <div
                className="px-3 py-2 text-center text-white text-xs font-semibold"
                style={{ backgroundColor: theme.fill }}
              >
                {branch.lessonTag}
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h5 className="text-sm font-semibold text-slate-900 text-center leading-snug mb-2">
                    {branch.title}
                  </h5>
                  <ul className="space-y-1.5 text-xs text-slate-700 border-t border-slate-100 pt-2">
                    {branch.keyPoints.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-1.5 leading-relaxed">
                        <span
                          className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: theme.fill }}
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div
                  className="rounded-md px-2 py-1.5 text-[11px] font-medium text-center"
                  style={{ backgroundColor: theme.tint, color: theme.fill }}
                >
                  素养：{branch.competencyTag}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Progression Note */}
      {data.progressionNote && (
        <div className="mt-4 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-center text-xs text-slate-700">
          <span className="font-semibold text-slate-900">进阶逻辑主线：</span>
          {data.progressionNote}
        </div>
      )}
    </div>
  );
}
