'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { extractModel } from '@/lib/ai/model'
import { buildExtractionPrompt } from '@/lib/ai/prompts'
import { createClient } from '@/lib/supabase/server'

/* 记忆提炼结果 schema */
const MemorySchema = z.object({
  should_save: z.boolean(),
  title: z.string().max(20),
  summary: z.string().max(300),
  source_quote: z.string().max(100).optional(),
})

/**
 * 从最近 10 条消息中提炼记忆
 * 由 chat-interface.tsx 在 onFinish 时调用
 */
export async function extractMemory() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  /* 取最近 10 条消息 */
  const { data: recentMessages } = await supabase
    .from('messages')
    .select('role, content')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)

  if (!recentMessages || recentMessages.length < 4) return  /* 消息太少不提炼 */

  const transcript = recentMessages
    .reverse()
    .map((m) => `${m.role === 'user' ? '用户' : 'AI'}：${m.content}`)
    .join('\n')

  const { object } = await generateObject({
    model: extractModel,
    schema: MemorySchema,
    prompt: buildExtractionPrompt(transcript),
  })

  if (!object.should_save) return

  await supabase.from('memories').insert({
    user_id: user.id,
    title: object.title,
    summary: object.summary,
    source_quote: object.source_quote ?? null,
  })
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
