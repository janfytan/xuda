import type { ApiItem } from '../types'
import { formatDate } from '../utils/format'

interface Props {
  item: ApiItem
  onAnalyze: () => void
}

export default function ScanResultCard({ item, onAnalyze }: Props) {
  const date = item.editTime ? formatDate(item.editTime * 1000) : '日期未知'
  const typeLabel = item.contentType === 'Answer' ? '回答' : item.contentType === 'Article' ? '文章' : item.contentType

  return (
    <div className="scan-card">
      <div className="scan-card-top">
        <span className="scan-votes">▲ {item.voteUpCount}</span>
        <span className="scan-type">{typeLabel}</span>
        <span className="scan-date">{date}</span>
      </div>
      <div className="scan-title">{item.title}</div>
      <div className="scan-author">@{item.authorName}</div>
      <p className="scan-excerpt">{item.contentText.slice(0, 120)}{item.contentText.length > 120 ? '…' : ''}</p>
      <div className="scan-card-actions">
        <a className="scan-link" href={item.url} target="_blank" rel="noreferrer">查看原文 ↗</a>
        <button className="btn btn-primary btn-sm" onClick={onAnalyze}>分析这条 →</button>
      </div>
    </div>
  )
}
