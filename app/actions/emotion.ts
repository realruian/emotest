'use server'

import { getAuthUser } from '@/lib/supabase/server'
import type { Emotion } from '@/lib/types'

export interface EmotionHighlight {
  day: string           // YYYY-MM-DD
  emotion: Emotion
  label: string         // 卡片上方小标签，如「最开心的一天」
  quote: string | null  // 代表原话（已去零宽空格、截断）
}

/*
 * 算法：从过去 N 天里挑出值得回看的几天。
 *
 * 规则：每种"有意义"的情绪取计数最高的一天；
 *   - happy / anxious / sad / angry：≥ 2 条才入选
 *   - calm：≥ 4 条才入选（平静日要足够安静才有"代表性"）
 *   - neutral 不展示（没什么可回看）
 *
 * 然后按日期倒序排，最近的在前。最多 5 张卡片。
 */

const KINDS: Array<{ emotion: Emotion; label: string; minCount: number }> = [
  { emotion: 'happy', label: '最开心的一天', minCount: 2 },
  { emotion: 'anxious', label: '最焦虑的一天', minCount: 2 },
  { emotion: 'sad', label: '最低落的一天', minCount: 2 },
  { emotion: 'angry', label: '最烦躁的一天', minCount: 2 },
  { emotion: 'calm', label: '安静的一天', minCount: 4 },
]

export async function getEmotionHighlights(days = 30): Promise<EmotionHighlight[]> {
  const { supabase, user } = await getAuthUser()
  if (!user) return []

  const since = new Date()
  since.setDate(since.getDate() - days)
  const sinceStr = since.toISOString().slice(0, 10)

  /* 1. 一次性拉聚合数据 */
  const { data: agg, error } = await supabase
    .from('user_emotion_daily')
    .select('day, emotion, cnt')
    .gte('day', sinceStr)

  if (error || !agg) {
    console.error('[getEmotionHighlights] 聚合查询失败:', error)
    return []
  }

  /* 2. 每种情绪取计数最高的一天（达到 minCount 才算） */
  const picks: Array<{ day: string; emotion: Emotion; label: string }> = []
  for (const kind of KINDS) {
    const candidates = agg
      .filter((r) => r.emotion === kind.emotion && (r.cnt as number) >= kind.minCount)
      .sort((a, b) => (b.cnt as number) - (a.cnt as number))
    if (candidates[0]) {
      picks.push({
        day: candidates[0].day as string,
        emotion: kind.emotion,
        label: kind.label,
      })
    }
  }

  /* 3. 并行去找每个 pick 的代表原话 */
  const quotes = await Promise.all(
    picks.map((p) => fetchQuote(supabase, user.id, p.day, p.emotion)),
  )

  /* 4. 组装 + 按日期倒序（最近的在最上） */
  return picks
    .map((p, i) => ({ ...p, quote: quotes[i] }))
    .sort((a, b) => b.day.localeCompare(a.day))
}

/*
 * 给定一天 + 一种情绪，从用户消息里挑一句"最有信息量"的：
 * - 过滤掉过短消息（"嗯"、"在"）
 * - 去掉假数据的零宽空格标记
 * - 按长度倒序选最长一条，超长截断到 60 字
 */
async function fetchQuote(
  supabase: Awaited<ReturnType<typeof getAuthUser>>['supabase'],
  userId: string,
  day: string,
  emotion: Emotion,
): Promise<string | null> {
  const startStr = day + 'T00:00:00+00:00'
  const next = new Date(day)
  next.setDate(next.getDate() + 1)
  const endStr = next.toISOString().slice(0, 10) + 'T00:00:00+00:00'

  const { data, error } = await supabase
    .from('messages')
    .select('content')
    .eq('user_id', userId)
    .eq('role', 'user')
    .eq('emotion', emotion)
    .gte('created_at', startStr)
    .lt('created_at', endStr)

  if (error || !data || data.length === 0) return null

  const candidates = (data as Array<{ content: string }>)
    .map((m) => m.content.replace(/​/g, '').trim())
    .filter((s) => s.length >= 3)

  if (candidates.length === 0) return null

  candidates.sort((a, b) => b.length - a.length)
  const best = candidates[0]
  return best.length > 60 ? best.slice(0, 58) + '…' : best
}
