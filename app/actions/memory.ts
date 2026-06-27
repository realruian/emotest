'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { extractModel } from '@/lib/ai/model'
import { buildExtractionPrompt } from '@/lib/ai/prompts'
import { getAuthUser } from '@/lib/supabase/server'

/* 记忆提炼结果 schema。
   - source_quote 允许 nullable：很多模型返回 null 而非省略，optional() 拒收会让整个 generateObject 抛错
   - title/summary 长度放宽：模型偶尔超出，太严会全链路失败
   - importance 1-10 评分，低于阈值丢弃，防止记忆膨胀污染 prompt
   - memory_type 三层分类，让 system prompt 注入时按 fact/event/state 分组 */
const MemorySchema = z.object({
  should_save: z.boolean(),
  title: z.string().max(50),
  summary: z.string().max(500),
  source_quote: z.string().max(200).nullable().optional(),
  memory_type: z.enum(['fact', 'event', 'state']),
  importance: z.number().int().min(1).max(10),
})

/* 重要性下限：低于这个分的记忆直接丢，避免每次发消息都把闲聊塞进 system prompt */
const IMPORTANCE_THRESHOLD = 4

export type ExtractMemoryResult =
  | { saved: true; title: string }
  | { saved: false; reason?: string }

/**
 * 从最近 10 条消息中提炼记忆
 * 由 chat-interface.tsx 在 onFinish 时调用
 * 返回 saved 状态供前端显示「我记住了你说的话」反馈
 */
export async function extractMemory(): Promise<ExtractMemoryResult> {
  try {
    const { supabase, user } = await getAuthUser()
    if (!user) {
      console.error('[extractMemory] 无登录用户')
      return { saved: false, reason: 'no-user' }
    }

    /* 取最近 10 条消息 */
    const { data: recentMessages, error: msgErr } = await supabase
      .from('messages')
      .select('role, content')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10)

    if (msgErr) {
      console.error('[extractMemory] 读取消息失败:', msgErr)
      return { saved: false, reason: 'read-fail' }
    }
    if (!recentMessages || recentMessages.length < 2) {
      console.log('[extractMemory] 消息不足，跳过', { count: recentMessages?.length ?? 0 })
      return { saved: false, reason: 'too-few-messages' }
    }

    const transcript = recentMessages
      .reverse()
      .map((m) => `${m.role === 'user' ? '用户' : 'AI'}：${m.content}`)
      .join('\n')

    const { object } = await generateObject({
      model: extractModel,
      schema: MemorySchema,
      prompt: buildExtractionPrompt(transcript),
    })

    console.log('[extractMemory] 模型返回:', object)

    if (!object.should_save) {
      console.log('[extractMemory] 模型判定无需保存')
      return { saved: false, reason: 'should-not-save' }
    }

    /* 重要性过滤：低分内容不入库，避免长期累积污染 system prompt */
    if (object.importance < IMPORTANCE_THRESHOLD) {
      console.log('[extractMemory] 重要性低于阈值，跳过', {
        importance: object.importance,
        threshold: IMPORTANCE_THRESHOLD,
        title: object.title,
      })
      return { saved: false, reason: 'low-importance' }
    }

    const { error: insertError } = await supabase.from('memories').insert({
      user_id: user.id,
      title: object.title,
      summary: object.summary,
      source_quote: object.source_quote ?? null,
      memory_type: object.memory_type,
      importance: object.importance,
    })

    if (insertError) {
      console.error('[extractMemory] 写入数据库失败:', insertError)
      return { saved: false, reason: 'insert-fail' }
    }

    console.log('[extractMemory] 已保存:', object.title)
    return { saved: true, title: object.title }
  } catch (e) {
    console.error('[extractMemory] 异常:', e)
    return { saved: false, reason: 'exception' }
  }
}

/* ── 记忆的 CRUD 操作（供记忆档案页调用） ── */

export async function updateMemory(id: string, title: string, summary: string) {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('memories')
    .update({ title, summary, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)  /* 确保只能改自己的 */

  if (error) throw new Error(error.message)
}

/**
 * 分页加载更多记忆（用游标分页，避免 OFFSET 漂移）
 * @param beforeCreatedAt 已有列表末尾的 created_at，拉取比它更早的
 */
export async function loadMoreMemories(beforeCreatedAt: string, limit = 20) {
  const { supabase, user } = await getAuthUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('memories')
    .select('*')
    .eq('user_id', user.id)
    .lt('created_at', beforeCreatedAt)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('[loadMoreMemories] 失败:', error)
    return []
  }
  return data ?? []
}

export async function deleteMemory(id: string) {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('memories')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)
}
