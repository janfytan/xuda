import type { ApiItem, FactPair, LiveCase, Verdict } from '../types'
import { searchZhihu, searchGlobal, zhidaChat, ZhihuError, extractUrls } from './zhihuApi'
import {
  factExtractPrompt,
  verdictPrompt,
  draftPrompt,
  parseJsonLoose,
} from './prompts'

/** 分析进度阶段（供前端展示流水线） */
export type Stage =
  | 'searching'
  | 'filtering'
  | 'extracting'
  | 'verifying'
  | 'judging'
  | 'drafting'
  | 'done'

export interface Progress {
  stage: Stage
  message: string
}

/** 搜索结果筛选参数 */
export interface ScanOptions {
  minVotes: number          // 最低赞数，默认 20
  minAgeMonths: number      // 最小月龄，默认 12
  fastModel: boolean        // 事实抽取是否用 fast 模型（更快）
}

export const DEFAULT_SCAN: ScanOptions = {
  minVotes: 20,
  minAgeMonths: 12,
  fastModel: true,
}

const MONTH = 30 * 24 * 3600 * 1000

/**
 * 第一步：实时搜索话题下的候选高赞旧回答
 * 按赞数排序，筛出"值得续答"的（高赞 + 够旧 + 有正文）
 */
export async function scanTopic(
  secret: string,
  topic: string,
  options: ScanOptions = DEFAULT_SCAN,
  onProgress?: (p: Progress) => void
): Promise<ApiItem[]> {
  onProgress?.({ stage: 'searching', message: '正在搜索知乎站内相关内容…' })
  const items = await searchZhihu(secret, topic, 10)

  onProgress?.({ stage: 'filtering', message: '正在筛选高赞旧回答…' })
  const now = Date.now()
  const cutoff = now - options.minAgeMonths * MONTH

  const qualified = items
    .filter((x) => x.voteUpCount >= options.minVotes)
    .filter((x) => x.editTime > 0 && x.editTime * 1000 <= cutoff)
    .filter((x) => x.contentText.length >= 30)
    .sort((a, b) => b.voteUpCount - a.voteUpCount)

  return qualified
}

/**
 * 第二步：把搜索原始项转成展示用的 LiveCase（尚未分析）
 */
export function toLiveCase(item: ApiItem, topic: string): LiveCase {
  const date = item.editTime
    ? new Date(item.editTime * 1000).toISOString().slice(0, 10)
    : '日期未知'
  return {
    id: item.contentId || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    topic,
    branch: 'none',
    old: {
      title: item.title,
      url: item.url,
      votes: item.voteUpCount,
      author: item.authorName,
      date,
      content: item.contentText,
    },
    facts: [],
    newSources: [],
    judgement: '',
    confidence: 'low',
    draft: '',
    status: 'pending',
  }
}

/**
 * 第三步：分析单条 —— 完整流水线
 * 抽事实 → 全网核实 → 判定 → 草稿
 */
export async function analyzeOne(
  secret: string,
  lc: LiveCase,
  options: ScanOptions = DEFAULT_SCAN,
  onProgress?: (p: Progress) => void
): Promise<LiveCase> {
  try {
    // 1) 抽取事实性陈述
    onProgress?.({ stage: 'extracting', message: '正在抽取可核查的事实性陈述…' })
    const extractRaw = await zhidaChat(
      secret,
      [{ role: 'user', content: factExtractPrompt({
        title: lc.old.title,
        contentType: 'Answer',
        contentId: lc.id,
        contentText: lc.old.content,
        url: lc.old.url,
        voteUpCount: lc.old.votes,
        authorName: lc.old.author,
        editTime: 0,
      }) }],
      options.fastModel ? 'zhida-fast-1p5' : 'zhida-thinking-1p5'
    )
    const extracted = parseJsonLoose<{ facts?: string[] }>(extractRaw)
    const facts = (extracted?.facts || []).filter((f) => typeof f === 'string' && f.trim())
      .slice(0, 6)

    if (facts.length === 0) {
      return {
        ...lc,
        status: 'none',
        branch: 'none',
        judgement: '这条内容没有可证伪的事实性陈述（观点/经验类），不适合做时效续答。',
      }
    }

    // 2) 全网搜索现行规定（只取近两年的新内容）
    onProgress?.({ stage: 'verifying', message: '正在全网核实现行规定与新情况…' })
    const twoYearsAgo = Math.floor(Date.now() / 1000) - 2 * 365 * 24 * 3600
    let currentInfo: ApiItem[] = []
    try {
      currentInfo = await searchGlobal(
        secret,
        `${lc.topic} 最新规定 政策 2025 2026`,
        10,
        twoYearsAgo
      )
    } catch (e) {
      // 全网搜索失败不致命，用空结果继续（判定会倾向 none）
      if (!(e instanceof ZhihuError)) throw e
    }

    // 3) zhida 时效判定
    onProgress?.({ stage: 'judging', message: '正在判定：过期 / 可补充 / 无事…' })
    const verdictRaw = await zhidaChat(
      secret,
      [{ role: 'user', content: verdictPrompt(lc.topic, facts, currentInfo) }],
      'zhida-thinking-1p5'
    )
    const verdict = parseJsonLoose<Verdict>(verdictRaw)

    if (!verdict || !['expired', 'supplement', 'none'].includes(verdict.branch)) {
      return {
        ...lc,
        status: 'error',
        error: '时效判定结果无法解析，请重试。',
      }
    }

    // 校验：每条事实对照必须有来源链接，否则丢弃
    const validItems: FactPair[] = (verdict.items || []).filter(
      (x) => x && x.new && extractUrls(x.evidence || '').length > 0
    )
    const sources = Array.from(new Set(validItems.flatMap((x) => extractUrls(x.evidence))))

    // none 分支：宁缺毋滥，不出草稿
    if (verdict.branch === 'none' || validItems.length === 0) {
      return {
        ...lc,
        status: 'none',
        branch: 'none',
        facts: validItems,
        newSources: sources,
        judgement: verdict.judgement || '未找到明确的过期或新增信息，建议人工核实。',
        confidence: verdict.confidence || 'low',
      }
    }

    // 4) 生成草稿
    onProgress?.({ stage: 'drafting', message: '正在生成可直接发布的续答草稿…' })
    const cleanVerdict: Verdict = { ...verdict, items: validItems }
    let draft = ''
    try {
      const draftRaw = await zhidaChat(
        secret,
        [{ role: 'user', content: draftPrompt(lc.topic, lc.old.url, cleanVerdict) }],
        'zhida-fast-1p5'
      )
      draft = draftRaw.trim().replace(/^```\s*/, '').replace(/\s*```$/, '').trim()
    } catch {
      // 草稿生成失败 → 用确定性模板兜底（保证不断链）
      draft = fallbackDraft(lc, cleanVerdict)
    }

    onProgress?.({ stage: 'done', message: '分析完成' })
    return {
      ...lc,
      status: 'done',
      branch: verdict.branch as 'expired' | 'supplement',
      facts: validItems,
      newSources: sources,
      judgement: verdict.judgement,
      confidence: verdict.confidence,
      draft,
    }
  } catch (e) {
    const msg = e instanceof ZhihuError ? e.message : '分析过程出错，请重试。'
    return { ...lc, status: 'error', error: msg }
  }
}

/** 草稿生成的确定性兜底模板（zhida 失败时用，保证闭环不断） */
function fallbackDraft(lc: LiveCase, verdict: Verdict): string {
  const lines = verdict.items.map(
    (x, i) => `${i + 1}. 原：「${x.old}」→ 现：「${x.new}」\n   依据：${x.evidence.split(' ')[0]}`
  )
  const head =
    verdict.branch === 'expired'
      ? `关于「${lc.topic}」：我按最新规定核实了一遍，有几处信息需要更新：`
      : `这条内容讲得很清楚，补个新情况（关于「${lc.topic}」）：`
  return [
    head,
    '',
    ...lines,
    '',
    `（原文：${lc.old.url}）`,
    '',
    verdict.branch === 'expired' ? '供后来人参考。' : '希望对需要的人有帮助。',
  ].join('\n')
}

/** 目标问题页 URL（用于"去知乎发布"跳转） */
export function targetQuestionUrl(lc: LiveCase): string {
  const q = lc.old.url.match(/zhihu\.com\/question\/(\d+)/)
  if (q) return `https://www.zhihu.com/question/${q[1]}`
  return lc.old.url
}
