'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface Props {
  /* 触发：本轮成功保存的记忆标题；为 null/undefined 时不显示 */
  title: string | null
  /* 持续时长，毫秒 */
  duration?: number
  /* 关闭回调（自动消失或手动关闭都会触发） */
  onClose: () => void
}

/**
 * 顶部条幅：本次对话首次写入记忆时浮现「我记住了你说的话」
 * 行为：fade-in → 停留 duration → fade-out → 调 onClose
 */
export function MemoryBanner({ title, duration = 3500, onClose }: Props) {
  const [phase, setPhase] = useState<'enter' | 'visible' | 'exit'>('enter')

  useEffect(() => {
    if (!title) return
    const t0 = setTimeout(() => setPhase('enter'), 0)
    const t1 = setTimeout(() => setPhase('visible'), 20)
    const t2 = setTimeout(() => setPhase('exit'), duration - 300)
    const t3 = setTimeout(() => onClose(), duration)
    return () => {
      clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); clearTimeout(t3)
    }
  }, [title, duration, onClose])

  if (!title) return null

  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-4 top-3 z-20 flex justify-center transition-all',
        phase === 'enter' && 'opacity-0 -translate-y-3 scale-95',
        phase === 'visible' && 'opacity-100 translate-y-0 scale-100',
        phase === 'exit' && 'opacity-0 -translate-y-2 scale-95',
      )}
      style={{
        transitionDuration: phase === 'exit' ? '260ms' : '420ms',
        transitionTimingFunction:
          phase === 'exit'
            ? 'cubic-bezier(0.4, 0, 1, 1)'
            : /* 进场带轻微 overshoot 的 spring */
              'cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}
    >
      <div className="corner-smooth pointer-events-auto flex items-center gap-2 rounded-full bg-white/70 px-4 py-1.5 backdrop-blur-sm ring-1 ring-inset ring-black/5 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
        <span className="text-[13px] text-text">我记住了你说的话 ✨</span>
        <Link
          href="/memory"
          className="text-[13px] text-accent hover:underline"
        >
          查看
        </Link>
      </div>
    </div>
  )
}
