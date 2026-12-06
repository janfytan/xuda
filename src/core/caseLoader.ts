import poolData from '../data/case_pool.json'
import type { Branch, Case, CasePool } from '../types'

const pool = poolData as CasePool

export const ALL_CASES: Case[] = pool.cases
export const SOURCE_STATS = pool.source_stats

export function getCase(id: string): Case | undefined {
  return ALL_CASES.find((c) => c.id === id)
}

export interface CaseFilter {
  branch: Branch | 'all'
  scene: string | 'all'
  keyword: string
}

export const DEFAULT_FILTER: CaseFilter = {
  branch: 'all',
  scene: 'all',
  keyword: '',
}

export function filterCases(filter: CaseFilter): Case[] {
  return ALL_CASES.filter((c) => {
    if (filter.branch !== 'all' && c.branch !== filter.branch) return false
    if (filter.scene !== 'all' && c.scene !== filter.scene) return false
    if (filter.keyword.trim()) {
      const kw = filter.keyword.trim().toLowerCase()
      const hay = [c.title, c.scene, c.old_content.title, c.old_content.fact, c.new_fact.fact]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
}

export function allScenes(): string[] {
  return Array.from(new Set(ALL_CASES.map((c) => c.scene))).sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

export function branchCounts(): { expired: number; supplement: number } {
  return {
    expired: ALL_CASES.filter((c) => c.branch === 'expired').length,
    supplement: ALL_CASES.filter((c) => c.branch === 'supplement').length,
  }
}

/**
 * P1：贴链接入口 —— 本地匹配案例池
 * 从知乎 URL 中提取问题/文章 ID，尝试匹配案例；匹配不到则返回 null，
 * 由调用方展示"未收录，可用疑点搜索"的降级提示。
 */
export function matchByUrl(url: string): Case | null {
  const idMatch = url.match(/\/(?:p|question|a|answer)\/(\d+)/)
  if (!idMatch) return null
  const id = idMatch[1]
  return ALL_CASES.find((c) => c.old_content.url.includes(`/${id}`)) ?? null
}
