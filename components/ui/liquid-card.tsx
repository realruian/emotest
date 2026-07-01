'use client'

import { useRef, useEffect, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/* 检测 Chromium 是否支持 SVG 作为 backdrop-filter 输入 */
function checkBackdropFilterUrl(): boolean {
  if (typeof document === 'undefined') return false
  const el = document.createElement('div')
  el.style.cssText = 'backdrop-filter: url(#t)'
  return el.style.backdropFilter === 'url(#t)' || el.style.backdropFilter === 'url("#t")'
}

/* 生成位移贴图：边缘用颜色通道编码折射方向，中心灰色=无位移 */
function buildDisplacementMap(w: number, h: number, r: number, depth: number): string {
  const yStart = Math.ceil((r / h) * 15)
  const yEnd = Math.floor(100 - (r / h) * 15)
  const xStart = Math.ceil((r / w) * 15)
  const xEnd = Math.floor(100 - (r / w) * 15)
  const svg = `<svg height="${h}" width="${w}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
<style>.m{mix-blend-mode:screen}</style>
<defs>
  <linearGradient id="Y" x1="0" x2="0" y1="${yStart}%" y2="${yEnd}%">
    <stop offset="0%" stop-color="#0F0"/><stop offset="100%" stop-color="#000"/>
  </linearGradient>
  <linearGradient id="X" x1="${xStart}%" x2="${xEnd}%" y1="0" y2="0">
    <stop offset="0%" stop-color="#F00"/><stop offset="100%" stop-color="#000"/>
  </linearGradient>
</defs>
<rect x="0" y="0" height="${h}" width="${w}" fill="#808080"/>
<g filter="blur(2px)">
  <rect x="0" y="0" height="${h}" width="${w}" fill="#000080"/>
  <rect x="0" y="0" height="${h}" width="${w}" fill="url(#Y)" class="m"/>
  <rect x="0" y="0" height="${h}" width="${w}" fill="url(#X)" class="m"/>
  <rect x="${depth}" y="${depth}" height="${h - 2 * depth}" width="${w - 2 * depth}" fill="#808080" rx="${r}" ry="${r}" filter="blur(${depth}px)"/>
</g>
</svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

/* 生成 SVG filter：嵌入位移贴图 → feDisplacementMap 折射 */
function buildFilter(w: number, h: number, r: number, depth: number, strength: number): string {
  const dmUrl = buildDisplacementMap(w, h, r, depth)
  const svg = `<svg height="${h}" width="${w}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
<defs>
  <filter id="lg" color-interpolation-filters="sRGB">
    <feImage x="0" y="0" height="${h}" width="${w}" href="${dmUrl}" result="dm"/>
    <feDisplacementMap in="SourceGraphic" in2="dm" scale="${strength}" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
</defs>
</svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '#lg'
}

interface Props {
  children: ReactNode
  className?: string
}

export function LiquidCard({ children, className }: Props) {
  const outerRef = useRef<HTMLDivElement>(null)
  const filterLayerRef = useRef<HTMLDivElement>(null)
  const supportsRef = useRef<boolean | null>(null)
  /* 缓存上一次的宽高，相同则跳过重建 SVG，避免 1px 抖动导致圆角闪烁 */
  const lastSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 })

  useEffect(() => {
    supportsRef.current = checkBackdropFilterUrl()
    const outer = outerRef.current
    const layer = filterLayerRef.current
    if (!outer || !layer) return

    function update() {
      const w = Math.round(outer!.offsetWidth)
      const h = Math.round(outer!.offsetHeight)
      if (w < 10 || h < 10) return
      /* 宽高完全一致就跳过；防止 ResizeObserver 同尺寸反复触发 */
      if (w === lastSizeRef.current.w && h === lastSizeRef.current.h) return
      lastSizeRef.current = { w, h }

      /* 圆角与 layout 保持一致：sm(640px) 用 40px，窄屏用 32px */
      const r = w >= 640 ? 40 : 32
      const depth = 30
      const strength = 95

      if (supportsRef.current) {
        const url = buildFilter(w, h, r, depth, strength)
        /* 不加 brightness > 1（推白）；saturate 用 1.0 保持背景原色，模拟物理玻璃 */
        layer!.style.backdropFilter =
          `blur(2px) url('${url}') blur(8px) saturate(1.0)`
      } else {
        /* Safari / Firefox 降级：纯磨砂，不调饱和 */
        layer!.style.backdropFilter = 'blur(14px) saturate(1.0)'
      }
    }

    update()
    const ro = new ResizeObserver(update)
    ro.observe(outer)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      ref={outerRef}
      className={cn('relative overflow-hidden', className)}
      /* translateZ(0) 把卡片提升到独立 GPU 合成层，避免外部动画引起的子像素重栅格化导致圆角抖动；
         contain: paint 把绘制范围限制在自身，背景动画不再触发卡片重绘 */
      style={{ transform: 'translateZ(0)', contain: 'paint' }}
    >
      {/* 折射/磨砂层。SSR 首屏初始值不加 brightness，避免白化 */}
      <div
        ref={filterLayerRef}
        className="pointer-events-none absolute inset-0 z-0"
        style={{ backdropFilter: 'blur(10px) saturate(1.0)' }}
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
