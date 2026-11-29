'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';

interface Props {
  message: string;
  onClose: () => void;
}

export default function ExportErrorBanner({ message, onClose }: Props) {
  return (
    <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 flex items-start gap-3 text-sm text-rose-900">
      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="font-semibold">导出失败</p>
        <p className="text-xs text-rose-800 mt-0.5">{message}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="text-xs text-rose-700 underline cursor-pointer shrink-0"
      >
        关闭
      </button>
    </div>
  );
}
