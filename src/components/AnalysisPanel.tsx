import { useState } from 'react'
import type { LiveCase } from '../types'
import { analyzeOne, targetQuestionUrl, DEFAULT_SCAN, type Progress } from '../core/liveAnalyzer'
import { copyText } from '../utils/clipboard'
import { recordCopy } from '../core/ledger'

interface Props {
  secret: string
  lc: LiveCase
  onUpdate: (lc: LiveCase) => void
  onBack: () => void
  onLedgerUpdate: () => void
}

const STAGE_LABELS: Record<string, string> = {
  extracting: '抽取事实',
  verifying: '全网核实',
  judging: '时效判定',
  drafting: '生成草稿',
  done: '完成',
}

export default function AnalysisPanel({ secret, lc, onUpdate, onBack, onLedgerUpdate }: Props) {
  const [progress, setProgress] = useState<Progress | null>(null)
  const [copied, setCopied] = useState(false)

  const needsAnalysis = lc.status === 'pending' || lc.status === 'error'

  async function runAnalysis() {
    onUpdate({ ...lc, status: 'analyzing' })
    const result = await analyzeOne(secret, lc, DEFAULT_SCAN, setProgress)
    onUpdate(result)
    setProgress(null)
  }

  async function handleCopy() {
    await copyText(lc.draft)
    recordCopy(lc.id, lc.topic, lc.branch === 'none' ? 'supplement' : lc.branch)
    setCopied(true)
    onLedgerUpdate()
    window.open(targetQuestionUrl(lc), '_blank', 'noopener,noreferrer')
    setTimeout(() => setCopied(false), 2500)
  }

  const branchLabel =
    lc.branch === 'expired' ? '❌ 可能过期'
    : lc.branch === 'supplement' ? '➕ 可补充'
    : lc.branch === 'none' ? '⚠️ 不适合续答' : '分析中'

  return (
    <div className="analysis">
      <button className="btn btn-ghost btn-sm" onClick={onBack}>← 返回扫描结果</button>

      <div className="an-head">
        <div>
          <div className="an-topic">话题：{lc.topic}</div>
          <h2>{lc.old.title}</h2>
          <div className="an-meta">
            <span className="scan-votes">▲ {lc.old.votes}</span>
            <span>@{lc.old.author}</span>
            <span>{lc.old.date}</span>
            <a href={lc.old.url} target="_blank" rel="noreferrer">查看原文 ↗</a>
          </div>
        </div>
        {lc.status === 'done' && <span className={`branch-badge branch-${lc.branch}`}>{branchLabel}</span>}
      </div>

      {/* 未分析状态 */}
      {needsAnalysis && (
        <div className="an-start">
          <p>这条回答有 <b>{lc.old.votes}</b> 个赞、发布于 <b>{lc.old.date}</b>。点击开始，系统会抽取其中可核查的事实，全网核实现行规定，再判定该如何续答。</p>
          {lc.error && <div className="wb-error">{lc.error}</div>}
          <button className="btn btn-primary btn-lg" onClick={runAnalysis}>开始时效分析 →</button>
          <div className="an-cost-note">将消耗约 4 次 API 调用（知乎搜索 1 + 全网搜索 1 + 直答 2），实名后每日额度充足。</div>
        </div>
      )}

      {/* 分析中流水线 */}
      {lc.status === 'analyzing' && (
        <div className="an-pipeline">
          <div className="pipeline-steps">
            {['extracting', 'verifying', 'judging', 'drafting'].map((s) => (
              <div key={s} className={`pipe-step ${progress?.stage === s ? 'active' : ''}`}>
                <span className="pipe-dot" />{STAGE_LABELS[s]}
              </div>
            ))}
          </div>
          <div className="wb-progress">
            <div className="spinner" />
            <span>{progress?.message || '正在分析…'}</span>
          </div>
        </div>
      )}

      {/* 无事分支 */}
      {lc.status === 'none' && (
        <div className="an-none">
          <div className="an-none-icon">⚠️</div>
          <h3>这条内容暂不适合做时效续答</h3>
          <p>{lc.judgement}</p>
          <p className="an-none-hint">按"宁缺毋滥"原则，没有找到明确的过期或新增信息时不生成草稿。你可以返回选择另一条分析。</p>
        </div>
      )}

      {/* 完成：判定 + 草稿 */}
      {lc.status === 'done' && (
        <>
          <div className="an-verdict">
            <div className="an-section-title">时效判定说明</div>
            <p>{lc.judgement}</p>
            <div className="an-confidence">置信度：{lc.confidence === 'high' ? '高' : lc.confidence === 'medium' ? '中' : '低'}</div>
          </div>

          <div className="an-compare">
            <div className="an-col an-col-old">
              <div className="an-col-title">知乎原文（旧）</div>
              <div className="an-old-content">{lc.old.content.slice(0, 500)}</div>
            </div>
            <div className="an-col an-col-new">
              <div className="an-col-title">现行规定 / 新情况</div>
              {lc.facts.map((f, i) => (
                <div key={i} className="fact-pair">
                  <div className="fact-old">原：「{f.old}」</div>
                  <div className="fact-new">现：「{f.new}」<span className={`fact-type fact-${f.type}`}>{f.type}</span></div>
                  <a className="fact-evidence" href={f.evidence.match(/https?:\/\/[^\s]+/)?.[0]} target="_blank" rel="noreferrer">来源：{f.evidence.split(' ')[0].slice(0, 50)}… ↗</a>
                </div>
              ))}
            </div>
          </div>

          <div className="an-draft">
            <div className="an-section-title">续答草稿 · 可直接粘贴发布</div>
            <div className="draft-box">{lc.draft}</div>
            <div className="an-draft-actions">
              <button className="btn btn-primary btn-lg" onClick={handleCopy}>
                {copied ? '✓ 已复制，已跳转知乎' : '复制并去知乎发布'}
              </button>
              <span className="an-draft-hint">复制后自动打开知乎问题页，粘贴即可发布 → 完成回流</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
