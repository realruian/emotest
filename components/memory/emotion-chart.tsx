'use client'

import { useEffect, useState } from 'react'
import type { Emotion } from '@/lib/types'
import { getEmotionDaily, type EmotionDailyPoint } from '@/app/actions/emotion'

/*
 * 情绪轨迹 mini-chart：
 * - 30 天堆叠柱图，每根柱子代表一天，从下往上按情绪占比堆叠
 * - 颜色按情绪语义：暖色 = 正向，冷色 = 负向，灰色 = 中性
 * - 没数据的天不画柱子（留空，让用户感知到"哪天没聊"）
 * - hover 柱子显示当天具体分布
 *
 * 为什么自绘 SVG 不用 chart 库：
 *   recharts ~40kB gzipped、chart.js ~60kB，对一个简单堆叠柱图杀鸡用牛刀，
 *   且引入会拖慢记忆页首屏。这里 SVG 不到 100 行搞定。
 */

const EMOTION_ORDER: Emotion[] = ['happy', 'calm', 'neutral', 'sad', 'anxious', 'angry']

const EMOTION_META: Record<Emotion, { color: string; label: string }> = {
  happy: { color: '#F5C26B', label: '开心' },
  calm: { color: '#A8C8B8', label: '平静' },
  neutral: { color: '#D4D4D4', label: '一般' },
  sad: { color: '#9DB4D0', label: '难过' },
  anxious: { color: '#C9A8D8', label: '焦虑' },
  angry: { color: '#D89A95', label: '烦躁' },
}

const DAYS = 30

export function EmotionChart() {
  const [data, setData] = useState<EmotionDailyPoint[] | null>(null)
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  useEffect(() => {
    getEmotionDaily(DAYS).then(setData)
  }, [])

  /* 把 server 数据按日期 key 化，方便按"今天往前 30 天"逐日查 */
  const byDay = new Map<string, EmotionDailyPoint>()
  for (const p of data ?? []) byDay.set(p.day, p)

  /* 生成 30 天日期序列（今天往前） */
  const today = new Date()
  const days: Array<{ day: string; point: EmotionDailyPoint | null }> = []
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    days.push({ day: key, point: byDay.get(key) ?? null })
  }

  /* loading 占位：固定高度避免布局抖动 */
  if (data === null) {
    return (
      <div className="h-[120px] rounded-2xl bg-white/40 backdrop-blur-sm animate-pulse" />
    )
  }

  /* 完全没数据：温和提示，不显示空图 */
  const hasAny = days.some((d) => d.point && totalOf(d.point) > 0)
  if (!hasAny) {
    return (
      <div className="rounded-2xl bg-white/50 backdrop-blur-sm px-5 py-6 text-center text-xs text-muted">
        多聊几次，这里会出现你最近 30 天的情绪轨迹
      </div>
    )
  }

  /* 算图表尺寸：固定 viewBox，CSS 自适应宽度 */
  const W = 600
  const H = 96
  const barGap = 2
  const barW = (W - barGap * (DAYS - 1)) / DAYS
  const maxCnt = Math.max(1, ...days.map((d) => (d.point ? totalOf(d.point) : 0)))

  return (
    <div className="rounded-2xl bg-white/50 backdrop-blur-sm px-5 py-4 ring-1 ring-inset ring-black/[0.04]">
      <div className="flex items-baseline justify-between mb-3">
        <h3 className="text-sm font-medium text-text">最近 30 天的情绪</h3>
        <span className="text-[11px] text-text/40">悬停看当天</span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[96px]"
        preserveAspectRatio="none"
      >
        {days.map((d, i) => {
          if (!d.point) return null
          const total = totalOf(d.point)
          if (total === 0) return null
          const x = i * (barW + barGap)
          let yCursor = H
          return (
            <g
              key={d.day}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {EMOTION_ORDER.map((e) => {
                const cnt = d.point!.counts[e]
                if (cnt === 0) return null
                const h = (cnt / maxCnt) * H
                yCursor -= h
                return (
                  <rect
                    key={e}
                    x={x}
                    y={yCursor}
                    width={barW}
                    height={h}
                    fill={EMOTION_META[e].color}
                    opacity={hoverIdx === null || hoverIdx === i ? 1 : 0.35}
                  />
                )
              })}
            </g>
          )
        })}
      </svg>

      {/* hover 详情 / 默认显示图例 */}
      <div className="mt-3 min-h-[20px] text-[11px]">
        {hoverIdx !== null && days[hoverIdx].point ? (
          <HoverDetail day={days[hoverIdx].day} point={days[hoverIdx].point!} />
        ) : (
          <Legend />
        )}
      </div>
    </div>
  )
}

function totalOf(p: EmotionDailyPoint): number {
  return Object.values(p.counts).reduce((a, b) => a + b, 0)
}

function HoverDetail({ day, point }: { day: string; point: EmotionDailyPoint }) {
  const date = new Date(day)
  const label = `${date.getMonth() + 1}月${date.getDate()}日`
  const entries = (Object.entries(point.counts) as Array<[Emotion, number]>)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])

  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-text/65">
      <span className="text-text/40">{label}</span>
      {entries.map(([e, n]) => (
        <span key={e} className="flex items-center gap-1">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ background: EMOTION_META[e].color }}
          />
          {EMOTION_META[e].label} {n}
        </span>
      ))}
    </div>
  )
}

function Legend() {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-text/45">
      {EMOTION_ORDER.map((e) => (
        <span key={e} className="flex items-center gap-1">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ background: EMOTION_META[e].color }}
          />
          {EMOTION_META[e].label}
        </span>
      ))}
    </div>
  )
}
