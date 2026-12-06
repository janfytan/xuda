import type { Case, LedgerEntry, LedgerAction } from '../types'

const KEY = 'xuda_ledger'

export function getLedger(): LedgerEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as LedgerEntry[]) : []
  } catch {
    return []
  }
}

export function record(c: Case, action: LedgerAction): LedgerEntry[] {
  const entry: LedgerEntry = {
    caseId: c.id,
    action,
    timestamp: Date.now(),
    scene: c.scene,
    branch: c.branch,
  }
  const next = [...getLedger(), entry]
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // localStorage 不可用时静默降级，不影响主流程
  }
  return next
}

/** 实时模式：记录一次"复制并去发布"（复用同一存储结构） */
export function recordCopy(caseId: string, scene: string, branch: 'expired' | 'supplement'): LedgerEntry[] {
  const entry: LedgerEntry = {
    caseId,
    action: 'copy',
    timestamp: Date.now(),
    scene,
    branch,
  }
  const next = [...getLedger(), entry]
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // localStorage 不可用时静默降级
  }
  return next
}

/** 去重后的"已续答条数"——同一个案例只算一条 */
export function getCount(): number {
  return new Set(getLedger().map((e) => e.caseId)).size
}

export function hasContinued(caseId: string): boolean {
  return getLedger().some((e) => e.caseId === caseId)
}

export function resetLedger(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}
