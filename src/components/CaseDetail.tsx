import type { Case } from '../types'
import { extractUrl, sourceLabel } from '../utils/format'

interface Props {
  c: Case
  onBack: () => void
  onGenerate: () => void
}

export default function CaseDetail({ c, onBack, onGenerate }: Props) {
  const isExpired = c.branch === 'expired'
  return (
    <div className="container">
      <button className="back-btn" onClick={onBack}>← 返回续答雷达</button>

      <div className="detail-head">
        <span className={`tag ${isExpired ? 'tag-expired' : 'tag-supplement'}`}>
          {isExpired ? '❌ 可能过期型' : '➕ 可补充型'}
        </span>
        <h1>{c.title}</h1>
        <div className="detail-meta">
          <span className="tag tag-scene">{c.scene}</span>
          <span>原内容赞 {c.old_content.votes}</span>
          <span>发布于 {c.old_content.date}</span>
          <span>置信度：{c.confidence}</span>
        </div>
      </div>

      <div className="compare-grid">
        {/* 旧内容 */}
        <div className="compare-col old">
          <div className="compare-label">📄 知乎原文（旧）</div>
          <div className="compare-row">
            <div className="compare-row-label">原文标题</div>
            <div className="compare-row-value">
              <a href={c.old_content.url} target="_blank" rel="noreferrer">
                {c.old_content.title} ↗
              </a>
            </div>
          </div>
          <div className="compare-row">
            <div className="compare-row-label">关键事实</div>
            <div className="compare-row-value">{c.old_content.fact}</div>
          </div>
          <div className="compare-row">
            <div className="compare-row-label">依据</div>
            <div className="compare-row-value">{c.old_content.evidence}</div>
          </div>
        </div>

        {/* 现行规定 / 新事实 */}
        <div className="compare-col new">
          <div className="compare-label">
            {isExpired ? '🆕 现行规定（新）' : '🆕 新情况（原回答未覆盖）'}
          </div>
          <div className="compare-row">
            <div className="compare-row-label">{isExpired ? '最新表述' : '新增信息'}</div>
            <div className="compare-row-value">{c.new_fact.fact}</div>
          </div>
          <div className="compare-row">
            <div className="compare-row-label">来源</div>
            <ul className="source-list">
              {c.new_fact.sources.map((s, i) => {
                const u = extractUrl(s)
                return (
                  <li key={i}>
                    · {u ? <a href={u} target="_blank" rel="noreferrer">{sourceLabel(s)} ↗</a> : s}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>

      <div className="judgement-box">
        <strong>判定：</strong>{c.judgement}
      </div>

      <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
        <button className="btn btn-primary" onClick={onGenerate}>
          生成续答草稿 →
        </button>
      </div>
    </div>
  )
}
