import { convertToModelMessages, generateText, type UIMessage } from 'ai'
import { chatModel } from '@/lib/ai/model'
import { buildSystemPrompt } from '@/lib/ai/prompts'
import { isPhotoImageMessage } from '@/lib/ai/photo-context'
import { tagEmotionAsync } from '@/lib/ai/tag-emotion'
import { getRelationshipState, recordRelationshipTurn } from '@/lib/relationship'
import type { createClient } from '@/lib/supabase/server'
import type { AiGender, AiPersona } from '@/lib/types'

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>

const MAX_MEMORIES_FOR_PROMPT = 50
const MAX_MESSAGES_FOR_JOB = 60

function toUiMessage(row: { id: string; role: string; content: string }): UIMessage | null {
  if (row.role !== 'user' && row.role !== 'assistant') return null
  if (isPhotoImageMessage(row.content)) return null

  return {
    id: row.id,
    role: row.role,
    parts: [{ type: 'text' as const, text: row.content }],
  } as UIMessage
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message?: unknown }).message)
  }
  return String(error)
}

export function isMissingChatGenerationJobsTableError(error: unknown): boolean {
  const message = getErrorMessage(error)
  return message.includes('chat_generation_jobs') && message.includes('schema cache')
}

export async function runChatGenerationJob(
  supabase: SupabaseServerClient,
  jobId: string,
) {
  const startedAt = new Date().toISOString()
  const { data: job, error: jobError } = await supabase
    .from('chat_generation_jobs')
    .update({
      status: 'running',
      started_at: startedAt,
      updated_at: startedAt,
    })
    .eq('id', jobId)
    .in('status', ['pending', 'running'])
    .select('id, user_id, character_id, user_message_id, request_text')
    .single()

  if (jobError || !job) {
    if (jobError && !isMissingChatGenerationJobsTableError(jobError)) {
      console.error('[chat-job] 读取任务失败:', jobError.message)
    }
    return
  }

  const userId = job.user_id as string
  const characterId = job.character_id as string
  const requestText = (job.request_text as string | null) ?? ''

  try {
    const [profileRes, characterRes] = await Promise.all([
      supabase
        .from('user_profiles')
        .select('nickname, memory_enabled, about_me')
        .eq('id', userId)
        .single(),
      supabase
        .from('ai_characters')
        .select('id, name, ai_persona, ai_gender, ai_custom_prompt')
        .eq('id', characterId)
        .eq('user_id', userId)
        .single(),
    ])

    const profile = profileRes.data
    const character = characterRes.data

    if (characterRes.error || !character) {
      throw new Error('角色不存在或无权限')
    }

    const [memoriesResult, relationship, historyResult] = await Promise.all([
      supabase
        .from('memories')
        .select('id, title, summary, memory_type')
        .eq('user_id', userId)
        .eq('character_id', characterId)
        .order('importance', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(MAX_MEMORIES_FOR_PROMPT),
      getRelationshipState(supabase, userId, characterId),
      supabase
        .from('messages')
        .select('id, role, content, created_at')
        .eq('user_id', userId)
        .eq('character_id', characterId)
        .order('created_at', { ascending: false })
        .limit(MAX_MESSAGES_FOR_JOB),
    ])

    if (historyResult.error) {
      throw new Error(historyResult.error.message)
    }

    const memories =
      profile?.memory_enabled !== false ? (memoriesResult.data ?? []) : []
    const uiMessages = (historyResult.data ?? [])
      .reverse()
      .map((row) => toUiMessage({
        id: row.id as string,
        role: row.role as string,
        content: row.content as string,
      }))
      .filter((message): message is UIMessage => Boolean(message))
    const modelMessages = await convertToModelMessages(uiMessages)
    const { text } = await generateText({
      model: chatModel,
      system: buildSystemPrompt(
        memories,
        profile?.nickname ?? null,
        ((character as { name?: string | null }).name ?? '小梦') || '小梦',
        profile?.about_me ?? '',
        ((character as { ai_persona?: string }).ai_persona as AiPersona) ?? 'gentle',
        ((character as { ai_gender?: string }).ai_gender as AiGender) ?? 'unspecified',
        (character as { ai_custom_prompt?: string | null }).ai_custom_prompt ?? '',
        relationship,
      ),
      messages: modelMessages,
    })

    const { data: assistantMessage, error: insertError } = await supabase
      .from('messages')
      .insert({
        user_id: userId,
        character_id: characterId,
        role: 'assistant',
        content: text,
      })
      .select('id')
      .single()

    if (insertError || !assistantMessage) {
      throw new Error(insertError?.message ?? 'assistant-message-insert-failed')
    }

    const completedAt = new Date().toISOString()
    await supabase
      .from('chat_generation_jobs')
      .update({
        status: 'completed',
        assistant_message_id: assistantMessage.id,
        completed_at: completedAt,
        updated_at: completedAt,
        error: null,
      })
      .eq('id', jobId)

    if (requestText) {
      recordRelationshipTurn(supabase, userId, characterId, requestText).catch((error) =>
        console.error('[chat-job] 关系温度更新失败:', error),
      )
    }
  } catch (error) {
    const message = getErrorMessage(error)
    console.error('[chat-job] 生成失败:', message)
    const failedAt = new Date().toISOString()
    await supabase
      .from('chat_generation_jobs')
      .update({
        status: 'failed',
        error: message,
        completed_at: failedAt,
        updated_at: failedAt,
      })
      .eq('id', jobId)
  }
}

export async function tagUserMessageForJob(
  supabase: SupabaseServerClient,
  messageId: string,
  text: string,
) {
  tagEmotionAsync(supabase, messageId, text).catch((error) =>
    console.error('[chat-job] 情绪打标启动失败:', error),
  )
}
