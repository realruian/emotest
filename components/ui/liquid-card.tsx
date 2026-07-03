'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  children: ReactNode
  className?: string
}

export function LiquidCard({ children, className }: Props) {
  return (
    <div
      className={cn('relative overflow-hidden', className)}
      /* translateZ(0) 把卡片提升到独立 GPU 合成层，避免外部动画引起的子像素重栅格化导致圆角抖动；
         contain: paint 把绘制范围限制在自身，背景动画不再触发卡片重绘 */
      style={{ transform: 'translateZ(0)', contain: 'paint' }}
    >
      {/* 轻量磨砂层：避免 SVG 折射滤镜在滚动时反复重建/重绘大面积 backdrop。 */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backdropFilter: 'blur(8px) saturate(1.02)',
          WebkitBackdropFilter: 'blur(8px) saturate(1.02)',
        }}
      />
      {/* 半透明白色玻璃底色——用 inline rgba 写死，避免 Tailwind v4 非默认刻度 /N 编译不出 */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.60)' }}
      />
      {/* 顶边高光：环境光在玻璃顶面的反射 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-px bg-gradient-to-r from-transparent via-white/95 to-transparent" />
      {/* 内边框：玻璃边缘微光 */}
      <div className="corner-smooth pointer-events-none absolute inset-0 z-0 rounded-[inherit] ring-1 ring-inset ring-white/70" />
      {/* 内容层 */}
      <div className="relative z-10 flex h-full w-full min-h-0 flex-col">
        {children}
      </div>
    </div>
  )
}
