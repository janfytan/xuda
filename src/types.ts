export type Branch = 'expired' | 'supplement'

export interface OldContent {
  type: string
  title: string
  url: string
  date: string
  votes: number
  fact: string
  evidence: string
}

export interface NewFact {
  fact: string
  sources: string[]
}

export interface Case {
  id: string
  branch: Branch
  scene: string
  title: string
  old_content: OldContent
  new_fact: NewFact
  judgement: string
  draft_tone: string
  confidence: string
}

export interface CasePool {
  generated_at: string
  source: string
  note: string
  cases: Case[]
  source_stats: Record<string, number>
}

export type LedgerAction = 'copy' | 'publish_click'

export interface LedgerEntry {
  caseId: string
  action: LedgerAction
  timestamp: number
  scene: string
  branch: Branch
}

export type ViewName = 'radar' | 'detail' | 'draft' | 'ledger'

// ===== 实时模式类型 =====

/** 知乎 API 返回的原始内容项 */
export interface ApiItem {
  title: string
  contentType: string
  contentId: string
  contentText: string
  url: string
  voteUpCount: number
  authorName: string
  editTime: number       // 秒级时间戳
  authorityLevel?: string
  rankingScore?: number
}

/** 单条时效判定中的事实对照 */
export interface FactPair {
  old: string
  new: string
  evidence: string
  type: '过期' | '新增'
}

/** zhida 时效判定的结构化输出 */
export interface Verdict {
  branch: Branch | 'none'
  items: FactPair[]
  judgement: string
  confidence: 'high' | 'medium' | 'low'
}

/** 一条完整的实时分析结果（可直接喂给草稿引擎） */
export interface LiveCase {
  id: string
  topic: string
  branch: Branch | 'none'
  old: {
    title: string
    url: string
    votes: number
    author: string
    date: string
    content: string
  }
  facts: FactPair[]
  newSources: string[]
  judgement: string
  confidence: 'high' | 'medium' | 'low'
  draft: string
  status: 'pending' | 'analyzing' | 'done' | 'error' | 'none'
  error?: string
}

/** 额度项 */
export interface QuotaItem {
  APIID: string
  APIName: string
  TotalQuota: number
  TotalUsed: number
  RemainingQuota: number
}
