'use server'

import { getAuthUser } from '@/lib/supabase/server'
import type { Emotion } from '@/lib/types'

export interface EmotionDailyPoint {
  /* YYYY-MM-DD */
  day: string
  /* 六种情绪当天的计数 */
  counts: Record<Emotion, number>
}

/*
 * 拉最近 N 天的情绪聚合数据，给前端折线/堆叠图用。
 * 视图 user_emotion_daily 已经按 user_id + day + emotion 聚合好，
 * RLS 自动限制只能看自己的行。
 */
export async function getEmotionDaily(days = 30): Promise<EmotionDailyPoint[]> {
  const { supabase, user } = await getAuthUser()
  if (!user) return []

  /* 算 N 天前的日期下限 */
  const since = new Date()
  since.setDate(since.getDate() - days)
  const sinceStr = since.toISOString().slice(0, 10)

  const { data, error } = await supabase
    .from('user_emotion_daily')
    .select('day, emotion, cnt')
    .gte('day', sinceStr)
    .order('day', { ascending: true })

  if (error) {
    console.error('[getEmotionDaily] 失败:', error)
    return []
  }

  /* 把同一天的多行 emotion 聚到一个对象里 */
  const byDay = new Map<string, EmotionDailyPoint>()
  for (const row of data ?? []) {
    const day = row.day as string
    let point = byDay.get(day)
    if (!point) {
      point = {
        day,
        counts: { happy: 0, calm: 0, sad: 0, anxious: 0, angry: 0, neutral: 0 },
      }
      byDay.set(day, point)
    }
    point.counts[row.emotion as Emotion] = row.cnt as number
  }

  return Array.from(byDay.values())
}
