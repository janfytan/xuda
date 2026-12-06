import { useState } from 'react'
import type { ViewName, LiveCase } from './types'
import { getCase } from './core/caseLoader'
import { getCount } from './core/ledger'
import { verifySecret } from './core/zhihuApi'
import { getSecret, clearSecret, hasSecret } from './utils/secret'
import SecretGate from './components/SecretGate'
import LiveWorkbench from './components/LiveWorkbench'
import AnalysisPanel from './components/AnalysisPanel'
import RadarList from './components/RadarList'
import CaseDetail from './components/CaseDetail'
import DraftPanel from './components/DraftPanel'
import LedgerPanel from './components/LedgerPanel'

type Mode = 'gate' | 'live' | 'static'

export default function App() {
  const [mode, setMode] = useState<Mode>(() => (hasSecret() ? 'live' : 'gate'))
  const [secret, setSecretState] = useState<string>(() => getSecret())

  // 静态模式状态
  const [view, setView] = useState<ViewName>('radar')
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [count, setCount] = useState(getCount())
  const [ledgerKey, setLedgerKey] = useState(0)

  // 实时模式状态
  const [liveCase, setLiveCase] = useState<LiveCase | null>(null)

  function refreshCount() {
    setCount(getCount())
    setLedgerKey((k) => k + 1)
  }

  async function handleVerify(v: string): Promise<{ ok: boolean; msg: string }> {
    try {
      await verifySecret(v)
      return { ok: true, msg: '' }
    } catch (e: any) {
      return { ok: false, msg: e?.message || '密钥验证失败，请检查后重试。' }
    }
  }

  function handleEnter(v: string) {
    setSecretState(v)
    setMode('live')
  }

  function handleClear() {
    clearSecret()
    setSecretState('')
    setMode('static')
    setView('radar')
  }

  function openCase(id: string) {
    setCurrentId(id)
    setView('detail')
  }

  const currentCase = currentId ? getCase(currentId) : undefined

  // 密钥门
  if (mode === 'gate') {
    return (
      <SecretGate
        secret={secret}
        onEnter={handleEnter}
        onSkip={() => setMode('static')}
        onClear={handleClear}
        onVerify={handleVerify}
      />
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-logo">续</div>
            <div>
              <div className="brand-title">续答 · Xuda</div>
              <div className="brand-sub">让值得更新的回答被续上 · 知乎黑客松 S3</div>
            </div>
          </div>
          <div className="topbar-right">
            {mode === 'live' && (
              <button
                className="mode-switch"
                onClick={() => { setMode('gate') }}
                title="切换模式 / 管理密钥"
              >
                ● 实时模式（已配置密钥）
              </button>
            )}
            {mode === 'static' && (
              <button className="mode-switch" onClick={() => setMode('gate')}>
                ○ 静态演示模式（点击配置密钥解锁实时）
              </button>
            )}
            <span className="ledger-badge">已续答 {count} 条</span>
            <button className="nav-btn" onClick={() => { setMode('static'); setView('radar') }}>雷达</button>
            <button className="nav-btn" onClick={() => { refreshCount(); setView('ledger') }}>账本</button>
          </div>
        </div>
      </header>

      {/* ===== 实时模式 ===== */}
      {mode === 'live' && (
        <>
          {!liveCase ? (
            <LiveWorkbench
              secret={secret}
              onAnalyze={setLiveCase}
              onSwitchStatic={() => setMode('static')}
            />
          ) : (
            <AnalysisPanel
              secret={secret}
              lc={liveCase}
              onUpdate={setLiveCase}
              onBack={() => setLiveCase(null)}
              onLedgerUpdate={refreshCount}
            />
          )}
        </>
      )}

      {/* ===== 静态模式 ===== */}
      {mode === 'static' && (
        <>
          {view === 'radar' && <RadarList onOpenCase={openCase} count={count} />}
          {view === 'detail' && currentCase && (
            <CaseDetail c={currentCase} onBack={() => setView('radar')} onGenerate={() => setView('draft')} />
          )}
          {view === 'draft' && currentCase && (
            <DraftPanel c={currentCase} onBack={() => setView('detail')} onLedgerUpdate={refreshCount} onShowLedger={() => setView('ledger')} />
          )}
          {view === 'ledger' && (
            <LedgerPanel key={ledgerKey} onBack={() => setView('radar')} onReset={refreshCount} />
          )}
          {!currentCase && (view === 'detail' || view === 'draft') && (
            <div className="empty"><div className="empty-title">案例不存在</div></div>
          )}
        </>
      )}
    </div>
  )
}
