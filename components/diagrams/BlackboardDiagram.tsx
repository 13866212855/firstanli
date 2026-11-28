'use client';

import React from 'react';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { BlackboardDiagramData } from '@/types/case-study';

interface Props {
  data: BlackboardDiagramData;
}

const COL_COLORS = ['#0284C7', '#0D9488', '#2563EB', '#4F46E5'];

export default function BlackboardDiagram({ data }: Props) {
  const cols = (data.columns || []).slice(0, 4);

  return (
    <div className="w-full bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
      {/* Blackboard Header */}
      <div className="bg-slate-900 text-white rounded-xl px-5 py-4 text-center mb-5">
        <p className="text-[11px] font-medium text-sky-400 tracking-wide mb-1">
          课时板书思维路径图
        </p>
        <h4 className="text-base sm:text-lg font-semibold leading-snug">
          {data.mainTitle || '课时板书设计'}
        </h4>
        {data.drivingQuestion && (
          <p className="text-xs text-sky-200 mt-1.5">
            核心驱动问题：{data.drivingQuestion}
          </p>
        )}
      </div>

      {/* Thinking Path Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {cols.map((col, idx) => {
          const accent = COL_COLORS[idx % COL_COLORS.length];
          return (
            <div key={idx} className="relative flex items-stretch gap-2">
              <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col">
                <div
                  className="text-white text-xs font-semibold text-center py-2 px-3 rounded-lg mb-3"
                  style={{ backgroundColor: accent }}
                >
                  {col.stageTitle}
                </div>
                <div className="flex-1 flex flex-col justify-start gap-2">
                  {col.nodes.map((node, nIdx) => (
                    <React.Fragment key={nIdx}>
                      <div
                        className="bg-white border rounded-lg px-3 py-2 text-xs text-slate-800 text-center leading-relaxed"
                        style={{ borderColor: accent }}
                      >
                        {node}
                      </div>
                      {nIdx < col.nodes.length - 1 && (
                        <div className="flex justify-center text-slate-400">
                          <ArrowDown className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
              {idx < cols.length - 1 && (
                <div className="hidden lg:flex items-center justify-center text-sky-600 -mr-2">
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Core Takeaway */}
      {data.coreTakeaway && (
        <div className="mt-5 bg-sky-50 border border-sky-200 rounded-lg px-4 py-3 text-center text-xs sm:text-sm font-medium text-sky-950">
          课堂思维凝练：{data.coreTakeaway}
        </div>
      )}
    </div>
  );
}
