'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * 滚入视口后逐字浮现的打字机组件。复用全局 .streaming-cursor 闪烁光标。
 * a11y：完整文本走 sr-only，让屏幕阅读器一次性念完；可见层逐字推进。
 * 系统级 prefers-reduced-motion 启用时直接显示完整文本，跳过动画。
 */
export function Typewriter({
  text,
  speed = 38,
  startDelay = 240,
}: {
  text: string
  /* 每字间隔 ms，越小越快 */
  speed?: number
  /* 进入视口后等待 ms 再开始打字，给容器动画让位 */
  startDelay?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(0)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    /* 尊重系统级动效降级偏好 */
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      const t = window.setTimeout(() => {
        setShown(text.length)
        setStarted(true)
      }, 0)
      return () => window.clearTimeout(t)
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          window.setTimeout(() => setStarted(true), startDelay)
          io.disconnect()
        }
      },
      { threshold: 0.5 },
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [startDelay, text.length])

  useEffect(() => {
    if (!started || shown >= text.length) return
    const t = window.setTimeout(() => setShown((n) => n + 1), speed)
    return () => window.clearTimeout(t)
  }, [started, shown, text.length, speed])

  const isDone = shown >= text.length
  return (
    <span ref={ref}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.slice(0, shown)}
        {started && !isDone && <span className="streaming-cursor">▍</span>}
      </span>
    </span>
  )
}
