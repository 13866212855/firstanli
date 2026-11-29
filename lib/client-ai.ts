export async function postJson<T>(url: string, body: unknown, fallbackError: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('网络连接失败，请检查网络后重试。');
  }

  const json: unknown = await res.json().catch(() => null);
  const errorText =
    typeof json === 'object' && json !== null && typeof (json as { error?: unknown }).error === 'string'
      ? (json as { error: string }).error
      : null;

  if (!res.ok) {
    throw new Error(errorText || `${fallbackError}（HTTP ${res.status}）`);
  }
  if (!json || typeof json !== 'object') {
    throw new Error(`${fallbackError}失败：服务端返回了无效数据。`);
  }
  return json as T;
}
