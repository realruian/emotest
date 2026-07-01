'use client'

import { useEffect, useState } from 'react'
import type { Emotion } from '@/lib/types'
import { getEmotionHighlights, type EmotionHighlight } from '@/app/actions/emotion'

/*
 * 「这 30 天里值得回看的几天」
 *
 * 不画图，做叙事化卡片：
 * - 每张卡片代表一天，由情绪极值挑出（最开心 / 最焦虑 / 最低落 / ...）
 * - 卡片显示日期 + 情绪小标签 + 那天用户说过的代表性原话
 * - 像被人翻日记，不像看报表
 *
 * 没数据时温和提示，不显示空骨架。
 */

const EMOTION_DOT: Record<Emotion, string> = {
  happy: '#C9A66B',
  calm: '#C8BBA8',
  neutral: '#D2CEC8',
  sad: '#A8AFB8',
  anxious: '#878E99',
  angry: '#6E6E78',
}

function formatDay(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  if (d.getFullYear() === now.getFullYear()) {
    return `${d.getMonth() + 1}月${d.getDate()}日`
  }
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

export function EmotionChart() {
  const [data, setData] = useState<EmotionHighlight[] | null>(null)

  useEffect(() => {
    getEmotionHighlights(30).then(setData)
  }, [])

  /* loading 占位：固定高度避免布局抖动 */
  if (data === null) {
    return <div className="corner-smooth h-[140px] rounded-2xl bg-white/40 backdrop-blur-sm animate-pulse" />
  }

  /* 完全没数据：温和提示，不展示空架子 */
  if (data.length === 0) {
    return (
      <div className="corner-smooth rounded-2xl bg-white/50 backdrop-blur-sm px-6 py-8 text-center text-xs text-muted">
        多聊几次，这里会出现这 30 天里值得回看的几天
      </div>
    )
  }

  return (
    <div className="corner-smooth rounded-2xl bg-white/50 backdrop-blur-sm px-6 py-5 ring-1 ring-inset ring-black/[0.04]">
      <div className="mb-4 text-[11px] tracking-[0.2em] text-text/40">
        这 30 天里值得回看的几天
      </div>

      <ul className="space-y-3.5">
        {data.map((h) => (
          <li key={`${h.day}-${h.emotion}`} className="flex gap-3">
            {/* 左侧色点：用情绪色，柔和不张扬 */}
            <span
              className="mt-[7px] h-2 w-2 shrink-0 rounded-full"
              style={{ background: EMOTION_DOT[h.emotion] }}
            />

            <div className="flex-1 min-w-0">
              {/* 顶行：日期 · 情绪标签 */}
              <div className="text-[13px] text-text/65">
                <span className="font-medium text-text/85">{formatDay(h.day)}</span>
                <span className="mx-1.5 text-text/30">·</span>
                <span>{h.label}</span>
              </div>

              {/* 原话引用（如果有），用 italic 像翻日记的笔迹 */}
              {h.quote && (
                <p className="mt-1 text-sm text-muted italic leading-relaxed">
                  &ldquo;{h.quote}&rdquo;
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
