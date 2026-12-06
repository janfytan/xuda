import { useState } from 'react'
import { setSecret, maskSecret } from '../utils/secret'

interface Props {
  secret: string
  onEnter: (secret: string) => void
  onSkip: () => void
  onClear: () => void
  onVerify: (secret: string) => Promise<{ ok: boolean; msg: string }>
}

export default function SecretGate({ secret, onEnter, onSkip, onClear, onVerify }: Props) {
  const [input, setInput] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit() {
    const v = input.trim()
    if (v.length < 20) {
      setError('密钥格式看起来不对（通常是一串 32 位以上的字符）')
      return
    }
    setVerifying(true)
    setError('')
    const result = await onVerify(v)
    setVerifying(false)
    if (!result.ok) {
      setError(result.msg)
      return
    }
    setSecret(v)
    onEnter(v)
  }

  return (
    <div className="gate-wrap">
      <div className="gate-card">
        <div className="gate-logo">续</div>
        <h1 className="gate-title">续答 · Xuda</h1>
        <p className="gate-sub">让值得更新的知乎回答被续上</p>
        <div className="gate-divider" />

        {secret ? (
          <>
            <div className="gate-status">
              <span className="gate-status-dot" />
              已配置密钥 <code>{maskSecret(secret)}</code>
            </div>
            <p className="gate-hint">实时模式已就绪，可以搜索真实知乎数据并判定时效。</p>
            <button className="btn btn-primary btn-block" onClick={() => onEnter(secret)}>
              进入实时工作台
            </button>
            <button className="btn btn-ghost btn-block" onClick={onClear}>
              清空密钥并切换到静态演示
            </button>
          </>
        ) : (
          <>
            <p className="gate-desc">
              输入你的<b>知乎开放平台 Access Secret</b>，即可实时搜索知乎高赞回答、核实现行规定并生成续答草稿。
            </p>
            <input
              className="gate-input"
              type="password"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="粘贴 Access Secret"
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
            {error && <div className="gate-error">{error}</div>}
            <button
              className="btn btn-primary btn-block"
              onClick={handleSubmit}
              disabled={verifying}
            >
              {verifying ? '正在验证密钥…' : '验证并进入实时模式'}
            </button>
            <button className="btn btn-ghost btn-block" onClick={onSkip}>
              暂不输入，先看静态演示
            </button>
            <div className="gate-security">
              <div className="gate-security-title">关于你的密钥</div>
              <ul>
                <li>仅保存在你自己的浏览器本地（localStorage），不会上传到任何服务器</li>
                <li>不写入源码、不进入部署包、不记录到日志</li>
                <li>没有密钥？到 <a href="https://developer.zhihu.com/profile" target="_blank" rel="noreferrer">知乎开放平台</a> 免费获取（实名认证后额度充足）</li>
              </ul>
            </div>
          </>
        )}
      </div>
      <div className="gate-footer">知乎黑客松 S3 · 湾区共创季 · AI × 知识与探索</div>
    </div>
  )
}
