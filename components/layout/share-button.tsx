'use client'

import { useEffect, useState } from 'react'
import { ShareCard } from './share-card'

/**
 * 顶部 nav 的「分享」按钮：点击弹出可保存的分享卡片（含二维码 + slogan）
 */
export function ShareButton() {
  const [open, setOpen] = useState(false)
  /* SSR 默认值——client 挂载后会被 window.location.origin 覆盖。
     默认用正式域是为了 SSR 渲染期间分享卡 / 二维码不闪一下 vercel 域 */
  const [origin, setOrigin] = useState('https://realruian.com')

  /* SSR 阶段拿不到 location，挂载后再读 */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const t = window.setTimeout(() => setOrigin(window.location.origin), 0)
      return () => window.clearTimeout(t)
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
