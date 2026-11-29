'use client';

import { useCallback, useState } from 'react';

const DEFAULT_KEY = 'default';

/**
 * 统一的"导出/下载"异步动作状态：busy、error、防重复点击。
 *
 * `run(fn, key?)` 可传一个 key（如 'unit' / 'ppt'），`busyKey` 指示当前正在跑的动作，
 * 便于在多个按钮并排时只在被点击的那个上显示 spinner；不传 key 时行为与旧版一致
 * （busy === true / false），已有调用方无需改动。
 */
export function useExportAction() {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (fn: () => Promise<void>, key: string = DEFAULT_KEY) => {
    setBusyKey(key);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : '导出失败，请稍后重试。');
    } finally {
      setBusyKey(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { busy: busyKey !== null, busyKey, error, clearError, run };
}
