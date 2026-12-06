import { useState } from 'react'
import type { ApiItem, LiveCase } from '../types'
import { scanTopic, toLiveCase, DEFAULT_SCAN, type Progress } from '../core/liveAnalyzer'
import ScanResultCard from './ScanResultCard'

interface Props {
  secret: string
  onAnalyze: (lc: LiveCase) => void
  onSwitchStatic: () => void
}

// 实测能稳定搜出"高赞旧回答"的话题词（赞数≥20 且发布时间>12个月）
const HOT_TOPICS = [
  '港澳通行证 签注 办理 攻略',
  '深圳 购房资格 社保 年限',
  '深圳 购车 摇号 指标',
  '港人 内地 医保 参保',
  '内地居民 香港银行 开户',
]

export default function LiveWorkbench({ secret, onAnalyze, onSwitchStatic }: Props) {
  const [topic, setTopic] = useState('')
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [results, setResults] = useState<ApiItem[]>([])
  const [error, setError] = useState('')
  const [scannedTopic, setScannedTopic] = useState('')

  async function handleScan(q?: string) {
    const query = (q ?? topic).trim()
    if (!query) {
      setError('请输入一个话题关键词')
      return
    }
    setTopic(query)
    setScanning(true)
    setError('')
    setResults([])
    setScannedTopic(query)
    try {
      const items = await scanTopic(secret, query, DEFAULT_SCAN, setProgress)
      setResults(items)
      if (items.length === 0) {
        setError('没有找到符合条件的"高赞旧回答"（需赞数≥20 且发布时间超过 12 个月）。换个更具体的话题试试，或到设置里调整筛选阈值。')
      }
    } catch (e: any) {
      setError(e?.message || '搜索失败，请检查密钥或稍后重试。')
    } finally {
      setScanning(false)
      setProgress(null)
    }
  }

  return (
    <div className="workbench">
      <div className="wb-head">
        <div>
          <div className="wb-mode-tag">实时模式</div>
          <h2>续答雷达 · 实时扫描</h2>
          <p className="wb-lead">输入一个话题，实时搜出知乎上"高赞但可能过时"的回答，再逐条判定该续什么。</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onSwitchStatic}>切换到静态演示</button>
      </div>

      <div className="wb-search">
        <input
          className="wb-input"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="例如：香港居民 深圳购房 条件"
          onKeyDown={(e) => e.key === 'Enter' && handleScan()}
        />
        <button className="btn btn-primary" onClick={() => handleScan()} disabled={scanning}>
          {scanning ? '扫描中…' : '开始扫描'}
        </button>
      </div>

      <div className="wb-quick">
        <span>试试：</span>
        {HOT_TOPICS.map((t) => (
          <button key={t} className="chip" onClick={() => handleScan(t)} disabled={scanning}>{t}</button>
        ))}
      </div>

      {scanning && progress && (
        <div className="wb-progress">
          <div className="spinner" />
          <span>{progress.message}</span>
        </div>
      )}

      {error && <div className="wb-error">{error}</div>}

      {results.length > 0 && (
        <div className="wb-results">
          <div className="wb-results-head">
            <h3>「{scannedTopic}」找到 {results.length} 条值得续答的高赞旧回答</h3>
            <span className="wb-results-note">按赞同数排序 · 发布时间均超过 12 个月</span>
          </div>
          <div className="scan-grid">
            {results.map((item) => (
              <ScanResultCard
                key={item.contentId || item.url}
                item={item}
                onAnalyze={() => onAnalyze(toLiveCase(item, scannedTopic))}
              />
            ))}
          </div>
        </div>
      )}

      {!scanning && !results.length && !error && (
        <div className="wb-empty">
          <div className="wb-empty-icon">🔍</div>
          <p>输入话题开始扫描。系统会实时调用知乎搜索，找出"高赞 + 够旧 + 有实质内容"的回答。</p>
        </div>
      )}
    </div>
  )
}
