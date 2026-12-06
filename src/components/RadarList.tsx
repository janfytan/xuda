import { useState } from 'react'
import type { Case } from '../types'
import {
  ALL_CASES, DEFAULT_FILTER, allScenes, branchCounts, filterCases, matchByUrl,
  type CaseFilter,
} from '../core/caseLoader'
import { formatVotes } from '../utils/format'
import { hasContinued } from '../core/ledger'

interface Props {
  onOpenCase: (id: string) => void
  count: number
}

const HINT_PRESETS = [
  '香港居民 深圳购房 2023',
  '港澳居民 内地医保 现行规定',
  '深圳 一签多行 签注 办理',
  '香港优才计划 申请条件 2021',
]

export default function RadarList({ onOpenCase, count }: Props) {
  const [filter, setFilter] = useState<CaseFilter>(DEFAULT_FILTER)
  const [url, setUrl] = useState('')
  const [urlResult, setUrlResult] = useState<{ ok: boolean; text: string; caseId?: string } | null>(null)

  const counts = branchCounts()
  const cases = filterCases(filter)
  const scenes = allScenes()

  function handleUrlMatch() {
    if (!url.trim()) return
    const matched = matchByUrl(url.trim())
    if (matched) {
      setUrlResult({ ok: true, text: `已匹配到案例「${matched.scene}」`, caseId: matched.id })
    } else {
      setUrlResult({
        ok: false,
        text: '这条链接暂未收录进雷达。可试试下方疑点搜索词，或从案例池中挑一个相近场景。',
      })
    }
  }

  return (
    <div className="container">
      <h1 className="page-title">续答雷达</h1>
      <p className="page-desc">
        {ALL_CASES.length} 条真实案例，每条都是一条"值得更新的知乎回答"——
        找到过期信息，或补上新情况，生成一条可直接发布的续答草稿。
        {count > 0 && <strong style={{ color: 'var(--supplement)' }}> 你已续答 {count} 条。</strong>}
      </p>

      {/* P1：贴链接入口 + 疑点搜索 */}
      <div className="enhance-box">
        <h3>🔗 贴一个知乎链接，或试试疑点搜索</h3>
        <p>粘贴知乎回答/文章链接，雷达会尝试匹配已收录案例；也可以点下方预设词快速定位。</p>
        <div className="url-input-row">
          <input
            className="url-input"
            placeholder="https://zhuanlan.zhihu.com/p/... 或问题链接"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleUrlMatch()}
          />
          <button className="btn btn-primary" onClick={handleUrlMatch}>匹配</button>
        </div>
        {urlResult && (
          <div className="result-note">
            {urlResult.text}{' '}
            {urlResult.caseId && (
              <button
                className="back-btn"
                style={{ marginBottom: 0 }}
                onClick={() => onOpenCase(urlResult.caseId!)}
              >
                查看分析 →
              </button>
            )}
          </div>
        )}
        <div className="hint-presets">
          {HINT_PRESETS.map((h) => (
            <button
              key={h}
              className="hint-chip"
              onClick={() => setFilter({ ...DEFAULT_FILTER, keyword: h.split(' ')[0] })}
            >
              {h}
            </button>
          ))}
        </div>
      </div>

      {/* 筛选栏 */}
      <div className="filter-bar">
        <div className="filter-group">
          <span className="filter-label">分支</span>
          <button
            className={`filter-chip ${filter.branch === 'all' ? 'active' : ''}`}
            onClick={() => setFilter({ ...filter, branch: 'all' })}
          >
            全部 {ALL_CASES.length}
          </button>
          <button
            className={`filter-chip ${filter.branch === 'expired' ? 'active' : ''}`}
            onClick={() => setFilter({ ...filter, branch: 'expired' })}
          >
            ❌ 可能过期 {counts.expired}
          </button>
          <button
            className={`filter-chip ${filter.branch === 'supplement' ? 'active' : ''}`}
            onClick={() => setFilter({ ...filter, branch: 'supplement' })}
          >
            ➕ 可补充 {counts.supplement}
          </button>
        </div>
        <div className="filter-group">
          <span className="filter-label">场景</span>
          <select
            className="filter-select"
            value={filter.scene}
            onChange={(e) => setFilter({ ...filter, scene: e.target.value })}
          >
            <option value="all">全部场景</option>
            {scenes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <input
          className="filter-search"
          placeholder="搜索关键词…"
          value={filter.keyword}
          onChange={(e) => setFilter({ ...filter, keyword: e.target.value })}
        />
      </div>

      {cases.length === 0 ? (
        <div className="empty">
          <div className="empty-title">没有匹配的案例</div>
          <div>换个筛选条件试试</div>
        </div>
      ) : (
        <div className="radar-grid">
          {cases.map((c: Case) => (
            <CaseCard key={c.id} c={c} onClick={() => onOpenCase(c.id)} />
          ))}
        </div>
      )}
    </div>
  )
}

function CaseCard({ c, onClick }: { c: Case; onClick: () => void }) {
  const done = hasContinued(c.id)
  return (
    <div className="case-card" onClick={onClick}>
      <div className="card-top">
        <span className={`tag ${c.branch === 'expired' ? 'tag-expired' : 'tag-supplement'}`}>
          {c.branch === 'expired' ? '❌ 可能过期' : '➕ 可补充'}
        </span>
        <span className="card-meta">{c.id}</span>
      </div>
      <h3 className="card-title">{c.title}</h3>
      <div className="card-fact">{c.new_fact.fact}</div>
      <div className="card-bottom">
        <span className="tag tag-scene">{c.scene}</span>
        <span className="card-votes">原内容赞 {formatVotes(c.old_content.votes)} · {c.old_content.date}</span>
        {done && <span className="card-done">✓ 已续答</span>}
      </div>
    </div>
  )
}
