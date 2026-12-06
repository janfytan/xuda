import type { ApiItem, QuotaItem } from '../types'

/**
 * 知乎开放平台 HTTP API 封装（浏览器直连版）
 *
 * 已验证事实（2026-12-06）：
 * - CORS 完全放行：access-control-allow-origin: *
 * - OPTIONS 预检允许 Authorization / X-Request-Timestamp / Content-Type
 * - Bearer + 秒级时间戳鉴权可用
 *
 * 合规边界：
 * - 密钥由用户在前端输入，仅存 localStorage，不进源码/ZIP/日志
 * - 所有错误真实上报，不伪造数据
 */

const BASE = 'https://developer.zhihu.com'

export class ZhihuError extends Error {
  code: number
  constructor(code: number, message: string) {
    super(message)
    this.code = code
    this.name = 'ZhihuError'
  }
}

function authHeaders(secret: string): Record<string, string> {
  return {
    Authorization: `Bearer ${secret}`,
    'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
    'Content-Type': 'application/json',
  }
}

/** 统一解析 Code/Message 外层 */
async function parseResponse<T>(res: Response): Promise<T> {
  let data: any
  try {
    data = await res.json()
  } catch {
    throw new ZhihuError(-1, `响应不是有效 JSON（HTTP ${res.status}）`)
  }
  const code = data?.Code
  if (code !== 0 && code !== undefined) {
    const msg = data?.Message || '未知错误'
    const hint =
      code === 20001 ? '密钥无效或已过期，请到开发者平台重新生成'
      : code === 30001 ? '触发频率限制或当日额度耗尽，请稍后重试'
      : code === 10001 ? '请求参数有误'
      : code === 90001 ? '知乎服务内部错误，请稍后重试'
      : ''
    throw new ZhihuError(code, `${msg}${hint ? ' —— ' + hint : ''}`)
  }
  // 直答 API 用 OpenAI 结构（无 Code 字段），交给调用方处理
  return data as T
}

/** ① 知乎站内搜索：拿高赞旧回答 */
export async function searchZhihu(
  secret: string,
  query: string,
  count = 10
): Promise<ApiItem[]> {
  const params = new URLSearchParams({ Query: query, Count: String(Math.min(count, 10)) })
  const res = await fetch(`${BASE}/api/v1/content/zhihu_search?${params}`, {
    method: 'GET',
    headers: authHeaders(secret),
  })
  const data = await parseResponse<any>(res)
  return (data?.Data?.Items || []).map(mapItem)
}

/** ② 全网搜索：核实现行规定。minPublishTime 为秒级时间戳，只保留新内容 */
export async function searchGlobal(
  secret: string,
  query: string,
  count = 10,
  minPublishTime?: number
): Promise<ApiItem[]> {
  const params = new URLSearchParams({ Query: query, Count: String(Math.min(count, 20)) })
  if (minPublishTime) {
    params.set('Filter', `publish_time>=${Math.floor(minPublishTime)}`)
  }
  const res = await fetch(`${BASE}/api/v1/content/global_search?${params}`, {
    method: 'GET',
    headers: authHeaders(secret),
  })
  const data = await parseResponse<any>(res)
  return (data?.Data?.Items || []).map(mapItem)
}

function mapItem(x: any): ApiItem {
  return {
    title: x.Title || '',
    contentType: x.ContentType || '',
    contentId: x.ContentID || '',
    contentText: stripHtml(x.ContentText || ''),
    url: (x.Url || '').split('?')[0],
    voteUpCount: Number(x.VoteUpCount) || 0,
    authorName: x.AuthorName || '知乎用户',
    editTime: Number(x.EditTime) || 0,
    authorityLevel: x.AuthorityLevel,
    rankingScore: x.RankingScore,
  }
}

function stripHtml(s: string): string {
  return s.replace(/<[^>]+>/g, '').replace(/&[a-zA-Z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim()
}

/** ③ 知乎直答 LLM（OpenAI 兼容） */
export async function zhidaChat(
  secret: string,
  messages: Array<{ role: string; content: string }>,
  model = 'zhida-thinking-1p5'
): Promise<string> {
  const res = await fetch(`${BASE}/v1/chat/completions`, {
    method: 'POST',
    headers: authHeaders(secret),
    body: JSON.stringify({ model, messages, stream: false }),
  })
  let data: any
  try {
    data = await res.json()
  } catch {
    throw new ZhihuError(-1, `直答响应不是有效 JSON（HTTP ${res.status}）`)
  }
  if (data?.error) {
    const code = data.error?.code || -1
    const msg = data.error?.message || '直答调用失败'
    throw new ZhihuError(typeof code === 'number' ? code : -1, msg)
  }
  const content = data?.choices?.[0]?.message?.content
  if (!content) throw new ZhihuError(-1, '直答返回内容为空')
  return content
}

/** ④ 额度查询（诊断用，不消耗业务额度） */
export async function getQuota(secret: string): Promise<QuotaItem[]> {
  const res = await fetch(`${BASE}/api/v1/quota`, {
    method: 'GET',
    headers: authHeaders(secret),
  })
  const data = await parseResponse<any>(res)
  return data?.Data || []
}

/** 轻量连通性验证：一次最小搜索 */
export async function verifySecret(secret: string): Promise<boolean> {
  await searchZhihu(secret, '测试', 1)
  return true
}

/** 从任意文本中抽取 URL（用于来源链接） */
export function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s）)"'<>]+/g) || []
  return Array.from(new Set(matches))
}
