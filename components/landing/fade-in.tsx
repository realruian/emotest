'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  children: ReactNode
  /* 进入视口后的延迟，毫秒。用于错峰让多个元素逐个浮现 */
  delay?: number
  /* 垂直偏移量，越大「升起」感越明显 */
  offset?: number
  className?: string
  as?: 'div' | 'section' | 'article' | 'p' | 'h1' | 'h2' | 'h3'
}

/* 滚动进入视口时淡入 + 上浮。零依赖，纯 IntersectionObserver */
export function FadeIn({
  children,
  delay = 0,
  offset = 24,
  className,
  as: Tag = 'div',
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setTimeout(() => setVisible(true), delay)
            io.disconnect()
          }
        })
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [delay])

  return (
    <Tag
      ref={ref as never}
      className={cn(
        'transition-[opacity,transform] duration-[700ms] ease-out',
        visible ? 'opacity-100 translate-y-0' : 'opacity-0',
        className,
      )}
      style={!visible ? { transform: `translateY(${offset}px)` } : undefined}
    >
      {children}
    </Tag>
  )
}
