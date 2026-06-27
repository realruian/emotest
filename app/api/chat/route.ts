import { streamText, convertToModelMessages, type UIMessage } from 'ai'
import { chatModel } from '@/lib/ai/model'
import { buildSystemPrompt } from '@/lib/ai/prompts'
import { createClient } from '@/lib/supabase/server'
import type { AiGender, AiPersona, Memory } from '@/lib/types'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: Request) {
  const supabase = await createClient()

  /* ── 鉴权 ── */
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return new Response('Unauthorized', { status: 401 })
  }

  /* ── 读取请求体（v7 发送 UIMessage[] 格式） ── */
  const { messages } = await req.json() as { messages: UIMessage[] }

  /* ── 获取用户配置 ── */
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('nickname, ai_name, memory_enabled, about_me, ai_persona, ai_gender, ai_custom_prompt')
    .eq('id', user.id)
    .single()

  /* ── 获取长期记忆（全部，注入 system prompt） ── */
  let memories: Memory[] = []
  if (profile?.memory_enabled !== false) {
    const { data } = await supabase
      .from('memories')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    memories = data ?? []
  }

  /* ── 保存最新用户消息到数据库 ── */
  const lastMsg = messages[messages.length - 1]
  if (lastMsg?.role === 'user') {
    const text = lastMsg.parts
      .filter((p) => p.type === 'text')
      .map((p) => (p as { type: 'text'; text: string }).text)
      .join('')
    if (text) {
      await supabase.from('messages').insert({ user_id: user.id, role: 'user', content: text })
    }
  }

  /* ── 转换为模型消息格式 ── */
  const modelMessages = await convertToModelMessages(messages)

  /* ── 流式调用 ── */
  const result = streamText({
    model: chatModel,
    system: buildSystemPrompt(
      memories,
      profile?.nickname ?? null,
      profile?.ai_name ?? '小敏',
      profile?.about_me ?? '',
      (profile?.ai_persona as AiPersona) ?? 'gentle',
      (profile?.ai_gender as AiGender) ?? 'unspecified',
      profile?.ai_custom_prompt ?? '',
    ),
    messages: modelMessages,
    async onFinish({ text }) {
      /* 流结束后保存 AI 回复 */
      await supabase.from('messages').insert({
        user_id: user.id,
        role: 'assistant',
        content: text,
      })
    },
  })

  return result.toTextStreamResponse()
}
