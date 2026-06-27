'use client'

import { useEffect, useState } from 'react'
import { ShareCard } from './share-card'

/**
 * 顶部 nav 的「分享」按钮：点击弹出可保存的分享卡片（含二维码 + slogan）
 */
export function ShareButton() {
  const [open, setOpen] = useState(false)
  const [origin, setOrigin] = useState('https://emotest-mu.vercel.app')

  /* SSR 阶段拿不到 location，挂载后再读 */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin)
    }
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm text-muted transition-colors duration-micro ease-soft hover:text-text"
      >
        分享
      </button>
      {open && <ShareCard url={origin} onClose={() => setOpen(false)} />}
    </>
  )
}
