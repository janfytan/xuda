import type { LedgerEntry } from '../types'
import { getLedger, getCount, resetLedger } from '../core/ledger'

interface Props {
  onBack: () => void
  onReset: () => void
}

export default function LedgerPanel({ onBack, onReset }: Props) {
  const entries: LedgerEntry[] = getLedger()
  const count = getCount()

  function fmtTime(ts: number) {
    return new Date(ts).toLocaleString('zh-CN', {
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    })
  }

  return (
    <div className="container">
      <button className="back-btn" onClick={onBack}>← 返回续答雷达</button>
      <h1 className="page-title">回流账本</h1>
      <p className="page-desc">每一次"复制并去发布"都会被记录。这是闭环的可见证据——产物真的流向了知乎。</p>

      <div className="ledger-stats">
        <div className="stat-card">
          <div className="stat-num">{count}</div>
          <div className="stat-label">已续答条数（去重）</div>
        </div>
        <div className="stat-card">
          <div className="stat-num" style={{ color: 'var(--expired)' }}>
            {entries.filter((e) => e.branch === 'expired').length}
          </div>
          <div className="stat-label">❌ 修订操作</div>
        </div>
        <div className="stat-card">
          <div className="stat-num" style={{ color: 'var(--supplement)' }}>
            {entries.filter((e) => e.branch === 'supplement').length}
          </div>
          <div className="stat-label">➕ 补全操作</div>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="empty">
          <div className="empty-title">还没有续答记录</div>
          <div>去雷达里挑一条案例，生成草稿并发布吧</div>
        </div>
      ) : (
        <div className="ledger-list">
          {entries.slice().reverse().map((e, i) => (
            <div className="ledger-item" key={`${e.timestamp}-${i}`}>
              <div>
                <span className={`tag ${e.branch === 'expired' ? 'tag-expired' : 'tag-supplement'}`}>
                  {e.branch === 'expired' ? '❌' : '➕'}
                </span>{' '}
                <strong>{e.scene}</strong>
                <span style={{ color: 'var(--ink-3)', fontSize: 12, marginLeft: 8 }}>
                  {e.caseId} · {e.action === 'copy' ? '已复制草稿' : '已点击发布'}
                </span>
              </div>
              <span className="ledger-time">{fmtTime(e.timestamp)}</span>
            </div>
          ))}
        </div>
      )}

      {entries.length > 0 && (
        <button
          className="btn btn-ghost"
          style={{ marginTop: 20 }}
          onClick={() => { resetLedger(); onReset() }}
        >
          清空账本
        </button>
      )}
    </div>
  )
}
