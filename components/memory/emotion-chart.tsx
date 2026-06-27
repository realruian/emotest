'use client'

import { useEffect, useState } from 'react'
import type { Emotion } from '@/lib/types'
import { getEmotionDaily, type EmotionDailyPoint } from '@/app/actions/emotion'

/*
 * 30 天情绪点阵（Daylio Year-in-Pixels 风格）
 *
 * 视觉语言：
 * - 30 颗"情绪珠子"，6 列 × 5 行，最早在左上，今天在右下
 * - 每颗珠子按当天主导情绪单色染色（不堆叠，避免数据感）
 * - 没数据的日子是淡淡的描边圆，保持节奏感
 * - hover 时圆轻轻放大，底部小字显示当天概况
 * - 没有图例、没有轴线、没有标签——像一串日记里的彩珠
 *
 * 为什么不堆叠柱图：
 *   情绪不是"数量"，是"质地"。堆叠柱看着像 Excel；
 *   单色点阵让用户一眼看出"哪些天偏暗、哪些天偏暖"，符合陪伴产品调性。
 */

const DAYS = 30
const COLS = 6
const ROWS = 5 // 6 × 5 = 30

/* 同分时的优先级：决定多情绪日子用哪个颜色染主导 */
const EMOTION_PRIORITY: Emotion[] = ['happy', 'angry', 'sad', 'anxious', 'calm', 'neutral']

/*
 * 配色逻辑（克制的双色轴 + 明度梯度）：
 *
 * 正向情绪走暖色（米金 → 浅暖米）
 * 中性 / 一般走中性米灰
 * 负向情绪走冷灰（浅冷灰 → 深冷灰，越深越重）
 *
 * 整套色饱和度都压得很低，避免"彩虹堆叠"的轻佻感；
 * 远看是一片明暗错落的"沙画珠子"，靠明度而非彩度区分；
 * 具体哪种情绪靠 hover 揭示，主视觉只需要"暖/冷/深浅"。
 */
const EMOTION_META: Record<Emotion, { color: string; label: string }> = {
  happy: { color: '#C9A66B', label: '开心' },    // 暖柔金
  calm: { color: '#C8BBA8', label: '平静' },     // 浅暖灰米
  neutral: { color: '#D2CEC8', label: '一般' },  // 中性米灰
  sad: { color: '#A8AFB8', label: '难过' },      // 浅冷灰
  anxious: { color: '#878E99', label: '焦虑' },  // 中冷灰
  angry: { color: '#6E6E78', label: '烦躁' },    // 深冷灰
}

export function EmotionChart() {
  const [data, setData] = useState<EmotionDailyPoint[] | null>(null)
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  useEffect(() => {
    getEmotionDaily(DAYS).then(setData)
  }, [])

  /* 把 server 数据按日期 key 化 */
  const byDay = new Map<string, EmotionDailyPoint>()
  for (const p of data ?? []) byDay.set(p.day, p)

  /* 生成 30 天序列：index 0 = 最早，index 29 = 今天 */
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
    return <div className="h-[180px] rounded-2xl bg-white/40 backdrop-blur-sm animate-pulse" />
  }

  /* 完全没数据：温和提示 */
  const hasAny = days.some((d) => d.point && totalOf(d.point) > 0)
  if (!hasAny) {
    return (
      <div className="rounded-2xl bg-white/50 backdrop-blur-sm px-5 py-8 text-center text-xs text-muted">
        多聊几次，这里会出现你最近 30 天的情绪轨迹
      </div>
    )
  }

  const hovered = hoverIdx !== null ? days[hoverIdx] : null

  return (
    <div className="rounded-2xl bg-white/50 backdrop-blur-sm px-6 py-5 ring-1 ring-inset ring-black/[0.04]">
      {/* 顶部一行小字，不抢戏 */}
      <div className="mb-4 text-[11px] tracking-[0.2em] text-text/40">
        最近 30 天
      </div>

      {/* 点阵主体 */}
      <div
        className="grid gap-[14px] mx-auto"
        style={{
          gridTemplateColumns: `repeat(${COLS}, 18px)`,
          gridTemplateRows: `repeat(${ROWS}, 18px)`,
          width: 'fit-content',
        }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {days.map((d, i) => {
          const dom = d.point ? dominantEmotion(d.point) : null
          const isHover = hoverIdx === i
          const dim = hoverIdx !== null && !isHover
          return (
            <button
              key={d.day}
              type="button"
              onMouseEnter={() => setHoverIdx(i)}
              onFocus={() => setHoverIdx(i)}
              onBlur={() => setHoverIdx(null)}
              aria-label={d.day}
              className="relative h-[18px] w-[18px] rounded-full transition-all duration-200 ease-out"
              style={{
                background: dom ? EMOTION_META[dom].color : 'transparent',
                border: dom ? 'none' : '1.5px solid rgba(0,0,0,0.06)',
                opacity: dim ? 0.35 : 1,
                transform: isHover ? 'scale(1.35)' : 'scale(1)',
                boxShadow: dom && isHover ? `0 3px 10px ${EMOTION_META[dom].color}33` : 'none',
              }}
            />
          )
        })}
      </div>

      {/* 底部 hover 详情 / 默认提示，固定高度避免抖动 */}
      <div className="mt-5 min-h-[18px] text-center text-[12px]">
        {hovered ? (
          <HoverDetail day={hovered.day} point={hovered.point} />
        ) : (
          <span className="text-text/35">悬停每一颗，看那天的心情</span>
        )}
      </div>
    </div>
  )
}

function totalOf(p: EmotionDailyPoint): number {
  return Object.values(p.counts).reduce((a, b) => a + b, 0)
}

/* 多情绪同分时按 EMOTION_PRIORITY 决定显示哪个为主 */
function dominantEmotion(p: EmotionDailyPoint): Emotion | null {
  const entries = (Object.entries(p.counts) as Array<[Emotion, number]>)
    .filter(([, n]) => n > 0)
  if (entries.length === 0) return null
  const maxCnt = Math.max(...entries.map(([, n]) => n))
  const tied = entries.filter(([, n]) => n === maxCnt).map(([e]) => e)
  for (const e of EMOTION_PRIORITY) if (tied.includes(e)) return e
  return tied[0]
}

function HoverDetail({ day, point }: { day: string; point: EmotionDailyPoint | null }) {
  const date = new Date(day)
  const monthDay = `${date.getMonth() + 1}月${date.getDate()}日`

  if (!point || totalOf(point) === 0) {
    return <span className="text-text/45">{monthDay} · 这天没聊</span>
  }

  const dom = dominantEmotion(point)!
  const total = totalOf(point)
  const domCnt = point.counts[dom]
  const meta = EMOTION_META[dom]

  /* 单一情绪 / 多种情绪 用不同措辞，避免「主要是平静」这种机械感 */
  const phrase = domCnt === total
    ? `整天都是${meta.label}`
    : `主要是${meta.label}，也有别的`

  return (
    <span className="inline-flex items-center gap-2 text-text/70">
      <span
        className="inline-block h-2 w-2 rounded-full"
        style={{ background: meta.color }}
      />
      {monthDay} · {phrase}
    </span>
  )
}
