'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { extractModel } from '@/lib/ai/model'
import { buildExtractionPrompt } from '@/lib/ai/prompts'
import { createClient } from '@/lib/supabase/server'

/* 记忆提炼结果 schema。
   - source_quote 允许 nullable：很多模型返回 null 而非省略，optional() 拒收会让整个 generateObject 抛错
   - title/summary 长度放宽：模型偶尔超出，太严会全链路失败 */
const MemorySchema = z.object({
  should_save: z.boolean(),
  title: z.string().max(50),
  summary: z.string().max(500),
  source_quote: z.string().max(200).nullable().optional(),
})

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
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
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

    const { error: insertError } = await supabase.from('memories').insert({
      user_id: user.id,
      title: object.title,
      summary: object.summary,
      source_quote: object.source_quote ?? null,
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
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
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
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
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
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('memories')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)
}
