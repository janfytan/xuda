import type { Case } from '../types'

/**
 * 双模板草稿生成 —— 输出可直接粘贴到知乎的完成品。
 *
 * 硬性规则（勿破坏，这是产品逻辑支点）：
 * 1. 草稿必须带产品标识句（"我按最新规定核实了一遍" / "补个新情况"）
 * 2. 每条必须带来源链接（可信度支点）
 * 3. 不替用户下主观结论，只陈述事实与依据
 * 4. 长度控制在 150 字左右，粘贴即用
 */

function cleanSources(c: Case): string {
  const urls = c.new_fact.sources
    .map((s) => s.match(/https?:\/\/[^\s]+/)?.[0])
    .filter((u): u is string => Boolean(u))
  // 去重后最多取 2 条，避免草稿过长
  return Array.from(new Set(urls)).slice(0, 2).join('\n')
}

function splitFact(fact: string): string {
  // 新事实通常是一整句，按句号/分号拆成要点，取前 2 条
  const parts = fact.split(/[。；;]/).map((s) => s.trim()).filter((s) => s.length > 4)
  return parts.slice(0, 2).map((p, i) => `${i + 1}. ${p}。`).join('\n')
}

export function generateDraft(c: Case): string {
  const sources = cleanSources(c)
  const sourceBlock = sources ? `\n\n参考：\n${sources}` : ''

  if (c.branch === 'expired') {
    return [
      `关于「${c.scene}」：一处需要更新的信息`,
      '',
      '我按最新规定核实了一遍，这条内容里有信息已经变了：',
      '',
      splitFact(c.new_fact.fact),
      '',
      `（原文：${c.old_content.url.split('?')[0]}）`,
      sourceBlock,
      '',
      '供后来人参考。',
    ].join('\n')
  }

  // supplement
  return [
    `补充一个「${c.scene}」的新情况`,
    '',
    '这条内容讲得很清楚，补个新情况：',
    '',
    splitFact(c.new_fact.fact),
    sourceBlock,
    '',
    `（原文：${c.old_content.url.split('?')[0]}）`,
    '',
    '希望对需要的人有帮助。',
  ].join('\n')
}

export function draftTitle(c: Case): string {
  return c.branch === 'expired'
    ? `关于「${c.scene}」：一处需要更新的信息`
    : `补充一个「${c.scene}」的新情况`
}

export function questionUrl(c: Case): string {
  // 文章类旧内容跳作者主页/文章；回答类跳问题页
  const u = c.old_content.url.split('?')[0]
  const qMatch = u.match(/zhihu\.com\/question\/(\d+)/)
  if (qMatch) return `https://www.zhihu.com/question/${qMatch[1]}`
  // zhuanlan 文章 → 打开文章本身（用户可从评论区/关联问题发布）
  return u
}
