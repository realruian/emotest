'use client'

import { useState } from 'react'

/**
 * 顶部 nav 的「分享」按钮：复制落地页 URL 到剪贴板，2 秒内显示「已复制」
 */
export function ShareButton() {
  const [copied, setCopied] = useState(false)

  async function handleClick() {
    /* 落地页就是 site origin。在 SSR 环境下不可用 location，所以走 client */
    const url = window.location.origin
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* 旧浏览器或权限不足：fallback 选中文本 */
      const ta = document.createElement('textarea')
      ta.value = url
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-sm text-muted transition-colors duration-micro ease-soft hover:text-text"
    >
      {copied ? '已复制 ✓' : '分享'}
    </button>
  )
}
