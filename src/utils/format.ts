export function formatDate(ts: number): string {
  try {
    return new Date(ts).toISOString().slice(0, 10)
  } catch {
    return '日期未知'
  }
}

export function formatVotes(v: number): string {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`
  return String(v)
}

/** 把来源字符串里的 URL 提取出来，用于渲染可点击链接 */
export function extractUrl(source: string): string | null {
  return source.match(/https?:\/\/[^\s]+/)?.[0] ?? null
}

/** 来源标题：去掉 URL 部分，保留媒体名 */
export function sourceLabel(source: string): string {
  return source.replace(/https?:\/\/[^\s]+/g, '').trim() || '查看来源'
}
