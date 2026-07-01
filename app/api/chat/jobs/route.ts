import { after, NextResponse } from 'next/server'
import {
  isMissingChatGenerationJobsTableError,
  runChatGenerationJob,
  tagUserMessageForJob,
} from '@/lib/ai/chat-generation-job'
import { getAuthUser } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: Request) {
  const { supabase, user } = await getAuthUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => ({}))
  const characterId = typeof body.characterId === 'string' ? body.characterId : ''
  const text = typeof body.text === 'string' ? body.text.trim() : ''

  if (!characterId) {
    return NextResponse.json({ error: 'Missing characterId' }, { status: 400 })
  }
  if (!text) {
    return NextResponse.json({ error: '消息不能为空' }, { status: 400 })
  }

  const { data: character, error: characterError } = await supabase
    .from('ai_characters')
    .select('id')
    .eq('id', characterId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (characterError || !character) {
    return NextResponse.json({ error: 'Character not found' }, { status: 404 })
  }

  const { data: userMessage, error: userMessageError } = await supabase
    .from('messages')
    .insert({
      user_id: user.id,
      character_id: characterId,
      role: 'user',
      content: text,
    })
    .select('id, content, created_at')
    .single()

  if (userMessageError || !userMessage) {
    return NextResponse.json(
      { error: userMessageError?.message ?? '保存用户消息失败' },
      { status: 500 },
    )
  }

  tagUserMessageForJob(supabase, userMessage.id as string, text)

  const { data: job, error: jobError } = await supabase
    .from('chat_generation_jobs')
    .insert({
      user_id: user.id,
      character_id: characterId,
      user_message_id: userMessage.id,
      status: 'pending',
      request_text: text,
    })
    .select('id, status')
    .single()

  if (jobError || !job) {
    if (jobError && isMissingChatGenerationJobsTableError(jobError)) {
      return NextResponse.json(
        { error: '请先执行第 5 步 Supabase SQL：聊天生成任务不中断' },
        { status: 500 },
      )
    }
    return NextResponse.json(
      { error: jobError?.message ?? '创建生成任务失败' },
      { status: 500 },
    )
  }

  after(async () => {
    await runChatGenerationJob(supabase, job.id as string)
  })

  return NextResponse.json({
    jobId: job.id,
    status: job.status,
    userMessage: {
      id: userMessage.id,
      content: userMessage.content,
      createdAt: userMessage.created_at,
    },
  })
}
