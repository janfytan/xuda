/**
 * Access Secret 本地存取
 * 只存 localStorage，不进源码/ZIP/日志/网络响应
 * 密钥不回显：UI 只显示后 4 位
 */

const KEY = 'xuda_zhihu_secret'

export function getSecret(): string {
  try {
    return localStorage.getItem(KEY) || ''
  } catch {
    return ''
  }
}

export function setSecret(secret: string): void {
  try {
    localStorage.setItem(KEY, secret.trim())
  } catch {
    // localStorage 不可用时静默失败（隐私模式）
  }
}

export function clearSecret(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

export function hasSecret(): boolean {
  return getSecret().length >= 20
}

export function maskSecret(secret: string): string {
  if (secret.length <= 4) return '••••'
  return '••••' + secret.slice(-4)
}
