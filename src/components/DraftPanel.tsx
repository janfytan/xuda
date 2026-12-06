import { useState } from 'react'
import type { Case } from '../types'
import { draftTitle, generateDraft, questionUrl } from '../core/draftEngine'
import { copyText } from '../utils/clipboard'
import { record } from '../core/ledger'

interface Props {
  c: Case
  onBack: () => void
  onLedgerUpdate: () => void
  onShowLedger: () => void
}

export default function DraftPanel({ c, onBack, onLedgerUpdate, onShowLedger }: Props) {
  const [toast, setToast] = useState('')
  const draft = generateDraft(c)
  const targetUrl = questionUrl(c)

  function flash(msg: string) {
    setToast(msg)
    window.setTimeout(() => setToast(''), 2400)
  }

  async function handleCopyAndGo() {
    const ok = await copyText(draft)
    if (ok) {
      record(c, 'copy')
      onLedgerUpdate()
      flash('已复制到剪贴板，正在打开知乎…')
      window.setTimeout(() => {
        window.open(targetUrl, '_blank', 'noopener,noreferrer')
      }, 500)
    } else {
      // 复制失败也不断路：提示手动选择，仍可跳转
      flash('复制失败，请手动选中文本复制')
      window.open(targetUrl, '_blank', 'noopener,noreferrer')
    }
  }

  function handleCopyOnly() {
    copyText(draft).then((ok) => {
      flash(ok ? '已复制到剪贴板' : '复制失败，请手动选中')
      if (ok) { record(c, 'copy'); onLedgerUpdate() }
    })
  }

  return (
    <div className="container">
      <button className="back-btn" onClick={onBack}>← 返回案例详情</button>
      <h1 className="page-title">续答草稿</h1>
      <p className="page-desc">下面是可直接粘贴到知乎的完成品。你只需复制、发布——不需要再组织语言。</p>

      <div className="draft-layout">
        <div className="draft-paper">
          <h2 style={{ fontSize: 18, margin: '0 0 18px' }}>{draftTitle(c)}</h2>
          <pre className="draft-text">{draft}</pre>
        </div>

        <div className="draft-side">
          <h3>发布三步</h3>
          <ol className="step-list">
            <li>点击「复制并去知乎发布」</li>
            <li>在知乎页面粘贴草稿</li>
            <li>发布，完成一次续答</li>
          </ol>
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleCopyAndGo}>
            复制并去知乎发布
          </button>
          <div style={{ marginTop: 10 }}>
            <button className="btn btn-ghost" style={{ width: '100%' }} onClick={handleCopyOnly}>
              仅复制草稿
            </button>
          </div>
          <p className="action-note">
            目标页面：<a href={targetUrl} target="_blank" rel="noreferrer">打开链接 ↗</a>
            <br />若浏览器拦截了新窗口，可点此手动打开。
          </p>
          <p className="action-note" style={{ marginTop: 16, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            草稿已带原文锚点与依据来源——这是产品可信度的支点。
          </p>
          <button className="back-btn" style={{ marginTop: 14, marginBottom: 0 }} onClick={onShowLedger}>
            查看回流账本 →
          </button>
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
