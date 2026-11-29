export async function postJson<T>(url: string, body: unknown, fallbackError: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('网络连接失败，请检查网络或服务是否运行后重试。');
  }

  let rawText = '';
  try {
    rawText = await res.text();
  } catch {
    throw new Error(`${fallbackError}失败：读取服务端响应超时或连接中断（HTTP ${res.status}）。`);
  }

  let json: unknown = null;
  if (rawText.trim()) {
    try {
      json = JSON.parse(rawText);
    } catch {
      json = null;
    }
  }

  const errorText =
    typeof json === 'object' && json !== null && typeof (json as { error?: unknown }).error === 'string'
      ? (json as { error: string }).error
      : null;

  if (!res.ok) {
    const contentType = res.headers.get('content-type') || '未知类型';
    const preview = rawText.trim().slice(0, 120);
    throw new Error(
      errorText ||
        `${fallbackError}失败（HTTP ${res.status}，${contentType}${preview ? `，${preview}` : ''}），请重试或检查后台配置。`
    );
  }
  if (!json || typeof json !== 'object') {
    const contentType = res.headers.get('content-type') || '未知类型';
    const preview = rawText.trim().slice(0, 80);
    throw new Error(
      `${fallbackError}失败：服务端返回了非 JSON 响应（HTTP ${res.status}，${contentType}${preview ? `，内容片段：${preview}` : '，响应体为空'}），可能是生成耗时过长触发网关超时或服务刚重启，请点击重试。`
    );
  }
  return json as T;
}
